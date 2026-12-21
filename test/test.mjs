import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import vm from 'node:vm';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
const RUNTIME_JS_PATH = path.join(ROOT_DIR, 'periodic-model-picker.js');
const INSTALL_MJS_PATH = path.join(ROOT_DIR, 'install.mjs');

const RUNTIME_SOURCE = fs.readFileSync(RUNTIME_JS_PATH, 'utf8');

function createStyleMock() {
  const props = new Map();
  return {
    setProperty(k, v) {
      props.set(k, String(v));
    },
    getPropertyValue(k) {
      return props.get(k) || '';
    },
    removeProperty(k) {
      props.delete(k);
    },
    _props: props
  };
}

function splitTopLevelSelectors(sel) {
  return String(sel)
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
}

function matchesSimpleSelector(el, selector) {
  if (!el || el.nodeType !== 1) return false;
  let rest = selector.trim();
  if (!rest) return false;

  // Support simple descendant/child tail like "[data-radix-popper-content-wrapper] > *" or ".ag-pt-dock-chip svg"
  if (rest.includes('>')) {
    const parts = rest.split('>').map((p) => p.trim());
    if (parts.length === 2) {
      return Boolean(el.parentElement && matchesSimpleSelector(el.parentElement, parts[0]) && matchesSimpleSelector(el, parts[1]));
    }
  }
  const spaceIdx = rest.indexOf(' ');
  if (spaceIdx !== -1 && !rest.slice(0, spaceIdx).includes('[')) {
    const ancSel = rest.slice(0, spaceIdx).trim();
    const descSel = rest.slice(spaceIdx + 1).trim();
    if (!matchesSimpleSelector(el, descSel)) return false;
    let anc = el.parentElement;
    while (anc && anc.nodeType === 1) {
      if (matchesSimpleSelector(anc, ancSel)) return true;
      anc = anc.parentElement;
    }
    return false;
  }
  if (rest === '*') return true;

  // Tag check at beginning
  const tagMatch = rest.match(/^([a-zA-Z0-9_-]+)/);
  if (tagMatch) {
    if (el.tagName.toLowerCase() !== tagMatch[1].toLowerCase()) return false;
    rest = rest.slice(tagMatch[1].length);
  }

  // Class checks & id & attribute checks
  while (rest.length > 0) {
    if (rest.startsWith('.')) {
      const m = rest.match(/^\.([a-zA-Z0-9_-]+)/);
      if (!m) return false;
      if (!el.classList.contains(m[1])) return false;
      rest = rest.slice(m[0].length);
    } else if (rest.startsWith('#')) {
      const m = rest.match(/^#([a-zA-Z0-9_-]+)/);
      if (!m) return false;
      if (el.getAttribute('id') !== m[1]) return false;
      rest = rest.slice(m[0].length);
    } else if (rest.startsWith('[')) {
      const m = rest.match(/^\[([a-zA-Z0-9_-]+)(?:(\*?=)"([^"]*)")?\]/);
      if (!m) return false;
      const attrName = m[1];
      const op = m[2];
      const expected = m[3];
      const actual = el.getAttribute(attrName);
      if (!op) {
        if (!el.hasAttribute(attrName)) return false;
      } else if (op === '=') {
        if (actual !== expected) return false;
      } else if (op === '*=') {
        if (actual === null || !actual.includes(expected)) return false;
      }
      rest = rest.slice(m[0].length);
    } else {
      return false;
    }
  }
  return true;
}

function matchesSelectorList(el, selectorList) {
  const parts = splitTopLevelSelectors(selectorList);
  for (const part of parts) {
    if (matchesSimpleSelector(el, part)) return true;
  }
  return false;
}

function createDomMock() {
  class MockClassList {
    constructor(el) {
      this.el = el;
      this.set = new Set();
    }
    _syncFromAttr(val) {
      this.set = new Set(String(val || '').split(/\s+/).filter(Boolean));
    }
    _syncToAttr() {
      const s = Array.from(this.set).join(' ');
      if (s) this.el._attrs.set('class', s);
      else this.el._attrs.delete('class');
    }
    add(...tokens) {
      tokens.forEach((t) => t && this.set.add(t));
      this._syncToAttr();
    }
    remove(...tokens) {
      tokens.forEach((t) => this.set.delete(t));
      this._syncToAttr();
    }
    contains(t) {
      return this.set.has(t);
    }
  }

  class MockElement {
    constructor(tagName, ownerDocument) {
      this.nodeType = 1;
      this.tagName = tagName.toUpperCase();
      this.ownerDocument = ownerDocument;
      this.parentNode = null;
      this.children = [];
      this._attrs = new Map();
      this.classList = new MockClassList(this);
      this.style = createStyleMock();
      this.listeners = new Map();
      this._textContent = '';
      this._innerHTML = '';
      this._rect = { left: 100, top: 100, width: 40, height: 36, right: 140, bottom: 136 };
      this.disabled = false;
      this.type = 'button';
    }
    get innerHTML() {
      return this._innerHTML;
    }
    set innerHTML(val) {
      this._innerHTML = String(val ?? '');
    }
    cloneNode(deep = false) {
      const copy = new MockElement(this.tagName.toLowerCase(), this.ownerDocument);
      for (const [k, v] of this._attrs.entries()) copy.setAttribute(k, v);
      copy._textContent = this._textContent;
      copy._innerHTML = this._innerHTML;
      if (deep) {
        for (const ch of this.children) copy.appendChild(ch.cloneNode(true));
      }
      return copy;
    }
    get parentElement() {
      return this.parentNode && this.parentNode.nodeType === 1 ? this.parentNode : null;
    }
    get firstChild() {
      return this.children[0] || null;
    }
    get isConnected() {
      let cur = this;
      while (cur) {
        if (cur === this.ownerDocument.documentElement) return true;
        cur = cur.parentNode;
      }
      return false;
    }
    get className() {
      return this.getAttribute('class') || '';
    }
    set className(val) {
      this.setAttribute('class', val);
    }
    get textContent() {
      if (this.children.length === 0) return this._textContent;
      return this._textContent + this.children.map((c) => c.textContent).join(' ');
    }
    set textContent(val) {
      this.children = [];
      this._textContent = String(val ?? '');
    }
    setAttribute(k, v) {
      const str = String(v);
      this._attrs.set(k, str);
      if (k === 'class') this.classList._syncFromAttr(str);
    }
    getAttribute(k) {
      return this._attrs.has(k) ? this._attrs.get(k) : null;
    }
    hasAttribute(k) {
      return this._attrs.has(k);
    }
    removeAttribute(k) {
      this._attrs.delete(k);
      if (k === 'class') this.classList._syncFromAttr('');
    }
    appendChild(child) {
      if (child.parentNode) child.parentNode.removeChild(child);
      child.parentNode = this;
      this.children.push(child);
      return child;
    }
    insertBefore(newNode, refNode) {
      if (!refNode) return this.appendChild(newNode);
      if (newNode.parentNode) newNode.parentNode.removeChild(newNode);
      const idx = this.children.indexOf(refNode);
      newNode.parentNode = this;
      if (idx === -1) this.children.push(newNode);
      else this.children.splice(idx, 0, newNode);
      return newNode;
    }
    removeChild(child) {
      const idx = this.children.indexOf(child);
      if (idx !== -1) {
        this.children.splice(idx, 1);
        child.parentNode = null;
      }
      return child;
    }
    contains(other) {
      if (other === this) return true;
      for (const ch of this.children) {
        if (ch.contains(other)) return true;
      }
      return false;
    }
    closest(selector) {
      let cur = this;
      while (cur && cur.nodeType === 1) {
        if (matchesSelectorList(cur, selector)) return cur;
        cur = cur.parentElement;
      }
      return null;
    }
    querySelectorAll(selector) {
      const res = [];
      const walk = (node) => {
        for (const ch of node.children) {
          if (matchesSelectorList(ch, selector)) res.push(ch);
          walk(ch);
        }
      };
      walk(this);
      return res;
    }
    querySelector(selector) {
      return this.querySelectorAll(selector)[0] || null;
    }
    getBoundingClientRect() {
      return this._rect;
    }
    addEventListener(type, fn, options) {
      if (!this.listeners.has(type)) this.listeners.set(type, []);
      const capture = options === true || Boolean(options && options.capture);
      this.listeners.get(type).push({ fn, capture });
    }
    removeEventListener(type, fn, options) {
      const list = this.listeners.get(type);
      if (!list) return;
      const capture = options === true || Boolean(options && options.capture);
      const idx = list.findIndex((entry) => entry.fn === fn && entry.capture === capture);
      if (idx !== -1) list.splice(idx, 1);
    }
    dispatchEvent(ev) {
      let stopped = false;
      const eventObj = ev || {};
      if (!eventObj.target) eventObj.target = this;
      const origStop = typeof eventObj.stopPropagation === 'function' ? eventObj.stopPropagation.bind(eventObj) : null;
      eventObj.stopPropagation = () => {
        stopped = true;
        if (origStop) origStop();
      };
      if (typeof eventObj.preventDefault !== 'function') {
        eventObj.preventDefault = () => {};
      }
      const bubbles = eventObj.bubbles !== false;

      // Collect ancestor chain from documentElement down to this
      const chain = [];
      let cur = this;
      while (cur) {
        chain.push(cur);
        cur = cur.parentElement;
      }

      // Capture phase (top -> parent)
      for (let i = chain.length - 1; i >= 1 && !stopped; i--) {
        const node = chain[i];
        const list = (node.listeners.get(eventObj.type) || []).slice();
        for (const entry of list) {
          if (entry.capture) entry.fn.call(node, eventObj);
        }
      }

      // Target phase
      if (!stopped) {
        const list = (this.listeners.get(eventObj.type) || []).slice();
        for (const entry of list) {
          entry.fn.call(this, eventObj);
        }
      }

      // Bubble phase (parent -> top)
      if (bubbles && !stopped) {
        for (let i = 1; i < chain.length && !stopped; i++) {
          const node = chain[i];
          const list = (node.listeners.get(eventObj.type) || []).slice();
          for (const entry of list) {
            if (!entry.capture) entry.fn.call(node, eventObj);
          }
        }
      }
      return true;
    }
    click() {
      this.dispatchEvent({ type: 'click', bubbles: true, preventDefault() {}, stopPropagation() {} });
    }
  }

  const doc = {
    documentElement: null,
    body: null,
    createElement(tag) {
      return new MockElement(tag, doc);
    },
    createElementNS(_ns, tag) {
      return new MockElement(tag, doc);
    },
    querySelectorAll(sel) {
      return doc.documentElement ? doc.documentElement.querySelectorAll(sel) : [];
    },
    querySelector(sel) {
      return doc.documentElement ? doc.documentElement.querySelector(sel) : null;
    },
    getElementById(id) {
      return doc.querySelector(`#${id}`);
    }
  };

  doc.documentElement = new MockElement('html', doc);
  doc.documentElement.setAttribute('data-ag-lang', 'zh-CN');
  doc.body = new MockElement('body', doc);
  doc.documentElement.appendChild(doc.body);

  return { doc, MockElement };
}

function loadRuntimeWithContext(extraSandbox = {}) {
  const storageMap = new Map();
  const cleanupHooks = [];
  const sandbox = {
    console,
    setTimeout,
    clearTimeout,
    RegExp,
    Object,
    Array,
    String,
    Number,
    Boolean,
    Math,
    Set,
    Map,
    WeakSet,
    Event: class MockEvent {
      constructor(type, init = {}) {
        this.type = type;
        Object.assign(this, init);
      }
      preventDefault() {}
      stopPropagation() {}
    },
    localStorage: {
      getItem: (k) => (storageMap.has(k) ? storageMap.get(k) : null),
      setItem: (k, v) => storageMap.set(k, String(v))
    },
    __AG_PT_ENABLE_TEST_API__: true,
    ctx: {
      onCleanup: (fn) => cleanupHooks.push(fn)
    },
    ...extraSandbox
  };
  sandbox.globalThis = sandbox;
  sandbox.window = sandbox;

  vm.createContext(sandbox);
  vm.runInContext(RUNTIME_SOURCE, sandbox);

  return {
    api: sandbox.__AG_PT_TEST_API__,
    sandbox,
    storageMap,
    cleanupHooks
  };
}

test('118-element IUPAC dataset integrity and center cavity clearance', () => {
  const { api } = loadRuntimeWithContext();
  const { ELEMENTS, CATEGORY_META } = api;

  assert.equal(ELEMENTS.length, 118, 'Must contain exactly 118 elements');

  const seenZ = new Set();
  const seenSym = new Set();
  const seenCoords = new Set();

  for (const el of ELEMENTS) {
    assert.ok(el.z >= 1 && el.z <= 118, `Invalid z: ${el.z}`);
    assert.ok(!seenZ.has(el.z), `Duplicate z: ${el.z}`);
    seenZ.add(el.z);

    assert.ok(el.sym && el.sym.length <= 2, `Invalid sym: ${el.sym}`);
    assert.ok(!seenSym.has(el.sym), `Duplicate sym: ${el.sym}`);
    seenSym.add(el.sym);

    assert.ok(CATEGORY_META[el.cat], `Unknown category: ${el.cat}`);
    assert.ok(el.en && el.zh && el.mass, `Missing metadata on z=${el.z}`);
    assert.ok(el.row >= 1 && el.row <= 10 && el.col >= 1 && el.col <= 18, `Out of grid bounds z=${el.z}`);

    // Verify Center Inspector Cavity (rows 1..3, cols 3..12) is completely empty
    if (el.row >= 1 && el.row <= 3) {
      assert.ok(el.col < 3 || el.col > 12, `Center cavity occupied by ${el.sym} at (${el.row}, ${el.col})`);
    }

    const coordKey = `${el.row}:${el.col}`;
    assert.ok(!seenCoords.has(coordKey), `Overlapping coordinate ${coordKey} at z=${el.z}`);
    seenCoords.add(coordKey);

    const shells = api.getElectronShells(el.z);
    assert.ok(Array.isArray(shells) && shells.length >= 1, `Missing electron shells for z=${el.z}`);
    const totalElectrons = shells.reduce((acc, c) => acc + c, 0);
    assert.equal(totalElectrons, el.z, `Electron shell sum mismatch for z=${el.z}: ${shells.join('-')}`);
  }

  assert.deepEqual(Array.from(api.getElectronShells(1)), [1]);
  assert.deepEqual(Array.from(api.getElectronShells(6)), [2, 4]);
  assert.deepEqual(Array.from(api.getElectronShells(10)), [2, 8]);
  assert.deepEqual(Array.from(api.getElectronShells(29)), [2, 8, 18, 1]);
  assert.deepEqual(Array.from(api.getElectronShells(79)), [2, 8, 18, 32, 18, 1]);
  assert.deepEqual(Array.from(api.getElectronShells(118)), [2, 8, 18, 32, 32, 18, 8]);

  // Verify 5-sig-fig atomic mass formatting across all 118 elements
  assert.equal(api.formatAtomicMass('1.008'), '1.0080');
  assert.equal(api.formatAtomicMass('4.0026'), '4.0026');
  assert.equal(api.formatAtomicMass('20.180'), '20.180');
  assert.equal(api.formatAtomicMass('65.38'), '65.380');
  assert.equal(api.formatAtomicMass('207.2'), '207.20');
  assert.equal(api.formatAtomicMass('294'), '[294]');
  for (const el of ELEMENTS) {
    const formatted = api.formatAtomicMass(el.mass);
    if (/^\d+$/.test(String(el.mass).trim())) {
      assert.equal(formatted, `[${el.mass}]`, `Radioactive element z=${el.z} should format as [massNumber]`);
    } else {
      assert.match(formatted, /^\d+\.\d+$/, `Measured element z=${el.z} should stay decimal without scientific notation`);
      assert.equal(formatted.replace('.', '').length, 5, `Measured element z=${el.z} (${formatted}) must have 5 significant figures`);
    }
  }
});

test('Model row parser and element matcher covers screenshot rows, aliases, and false-positive guards', () => {
  const { api } = loadRuntimeWithContext();
  const { parseModelRowText } = api;

  const neon = parseModelRowText('Gemini 4 Neon 中 新 ⓘ >');
  assert.equal(neon.cleanName, 'Gemini 4 Neon');
  assert.equal(neon.effort, '中');
  assert.equal(neon.isNew, true);
  assert.equal(neon.isOrchestrator, false);
  assert.equal(neon.element?.sym, 'Ne');
  assert.equal(neon.element?.z, 10);

  const carbon = parseModelRowText('Gemini 4 Carbon 中 新 ⓘ >');
  assert.equal(carbon.cleanName, 'Gemini 4 Carbon');
  assert.equal(carbon.element?.sym, 'C');

  const hydrogen = parseModelRowText('Gemini 4 Hydrogen 中 新 ⓘ >');
  assert.equal(hydrogen.cleanName, 'Gemini 4 Hydrogen');
  assert.equal(hydrogen.element?.sym, 'H');

  const orch = parseModelRowText('编排器 Gemini 4 Neon · 超高 新 ⓘ ✓');
  assert.equal(orch.isOrchestrator, true);
  assert.equal(orch.cleanName, '编排器 Gemini 4 Neon · 超高');
  assert.equal(orch.effort, '超高');
  assert.equal(orch.isNew, true);
  assert.equal(orch.element?.sym, 'Ne');

  const opus = parseModelRowText('Claude Opus 5.5 中 新 ⓘ >');
  assert.equal(opus.cleanName, 'Claude Opus 5.5');
  assert.equal(opus.element, null);
  assert.equal(opus.family, 'claude');

  const sonnet = parseModelRowText('Claude Sonnet 5.5 中 新 ⓘ >');
  assert.equal(sonnet.cleanName, 'Claude Sonnet 5.5');
  assert.equal(sonnet.element, null);
  assert.equal(sonnet.family, 'claude');

  // Future elements & spelling aliases
  assert.equal(parseModelRowText('Gemini 4 Argon High')?.element?.sym, 'Ar');
  assert.equal(parseModelRowText('Gemini 4 Aluminum')?.element?.z, 13);
  assert.equal(parseModelRowText('Gemini 4 Aluminium')?.element?.z, 13);
  assert.equal(parseModelRowText('Gemini 5 Cesium')?.element?.z, 55);
  assert.equal(parseModelRowText('Gemini 5 Caesium')?.element?.z, 55);
  assert.equal(parseModelRowText('Orchestrator (Gemini 4 Neon)')?.isOrchestrator, true);
  assert.equal(parseModelRowText('Orchestrator (Gemini 4 Neon)')?.element?.sym, 'Ne');
  assert.equal(parseModelRowText('Gemini 4 氖')?.element?.sym, 'Ne');

  // Non-element models should not false-match
  assert.equal(parseModelRowText('GPT-5.4 High')?.element, null);
  assert.equal(parseModelRowText('GPT-5.4 High')?.family, 'gpt');
  assert.equal(parseModelRowText('Gemini 3 Pro (High)')?.element, null);
  assert.equal(parseModelRowText('Gemini 3 Flash')?.element, null);

  // Effort subscripts
  assert.equal(api.formatEffortSubscript('最低'), 'm');
  assert.equal(api.formatEffortSubscript('Minimal'), 'm');
  assert.equal(api.formatEffortSubscript('低'), 'L');
  assert.equal(api.formatEffortSubscript('Low'), 'L');
  assert.equal(api.formatEffortSubscript('中'), 'M');
  assert.equal(api.formatEffortSubscript('Medium'), 'M');
  assert.equal(api.formatEffortSubscript('高'), 'H');
  assert.equal(api.formatEffortSubscript('High'), 'H');
  assert.equal(api.formatEffortSubscript('超高'), 'X');
  assert.equal(api.formatEffortSubscript('Extra High'), 'X');

  // Offload dual-model parser (English tooltip, Chinese tooltip, explicit dual-model text)
  const enOffload = api.extractOffloadModelsFromText(
    'Gemini 4 Neon that may offload routine steps to Gemini 4 Hydrogen. Same Gemini 4 Neon-level quality, fewer tokens used.'
  );
  assert.equal(enOffload?.primaryRaw, 'Gemini 4 Neon');
  assert.equal(enOffload?.secondaryRaw, 'Gemini 4 Hydrogen');

  const zhOffload = api.extractOffloadModelsFromText(
    '可将常规步骤分流至 Gemini 4 Hydrogen 执行的 Gemini 4 Neon 编排模型。保持 Gemini 4 Neon 同等质量，消耗更少 Token。'
  );
  assert.equal(zhOffload?.primaryRaw, 'Gemini 4 Neon');
  assert.equal(zhOffload?.secondaryRaw, 'Gemini 4 Hydrogen');

  const explicitOffload = api.extractOffloadModelsFromText(
    'Orchestrator Claude Opus 5.5 High + Gemini 4 Hydrogen Medium'
  );
  assert.equal(explicitOffload?.primaryRaw, 'Claude Opus 5.5 High');
  assert.equal(explicitOffload?.secondaryRaw, 'Gemini 4 Hydrogen Medium');
});

test('DOM integration: enhances model selector popover, forwards clicks, handles modes, ignores effort submenu, and cleans up', () => {
  const { doc } = createDomMock();
  const { api, sandbox, cleanupHooks } = loadRuntimeWithContext({
    document: doc,
    window: {
      innerWidth: 1280,
      innerHeight: 800,
      addEventListener() {},
      removeEventListener() {}
    }
  });

  // Trigger label
  const trigger = doc.createElement('button');
  trigger.setAttribute('data-testid', 'model-selector-trigger');
  trigger.textContent = '编排器 Gemini 4 Neon · 超高';
  doc.body.appendChild(trigger);

  // Build model popover matching user screenshot
  const menu = doc.createElement('div');
  menu.setAttribute('role', 'menu');
  const header = doc.createElement('div');
  header.textContent = '模型';
  menu.appendChild(header);

  const clickedLog = [];
  const makeRow = (label, hasSubmenu, isChecked = false) => {
    const btn = doc.createElement('button');
    btn.setAttribute('role', 'menuitem');
    if (hasSubmenu) btn.setAttribute('aria-haspopup', 'menu');
    if (isChecked) btn.setAttribute('aria-checked', 'true');
    btn.textContent = label;
    btn.addEventListener('click', () => clickedLog.push(label));
    menu.appendChild(btn);
    return btn;
  };

  const neonRow = makeRow('Gemini 4 Neon 中 新', true);
  makeRow('Gemini 4 Carbon 中 新', true);
  makeRow('Gemini 4 Hydrogen 中 新', true);
  const orchRow = makeRow('编排器 Gemini 4 Neon · 超高 新', false, true);
  // Attach an ⓘ info trigger on orchRow that mounts a native offload tooltip when hovered
  const orchInfoBtn = doc.createElement('button');
  orchInfoBtn.type = 'button';
  orchInfoBtn.setAttribute('data-testid', 'info-trigger');
  const orchInfoSvg = doc.createElement('svg');
  orchInfoSvg.innerHTML = '<circle cx="12" cy="12" r="10"/><path d="M12 16v-4"/><path d="M12 8h.01"/>';
  orchInfoBtn.appendChild(orchInfoSvg);
  let orchTipEl = null;
  orchInfoBtn.addEventListener('pointerenter', () => {
    if (!orchTipEl) {
      orchTipEl = doc.createElement('div');
      orchTipEl.setAttribute('role', 'tooltip');
      orchTipEl.textContent =
        '可将常规步骤分流至 Gemini 4 Hydrogen 低 执行的 Gemini 4 Neon 超高 编排模型。保持 Gemini 4 Neon 同等质量，消耗更少 Token。';
      doc.body.appendChild(orchTipEl);
    }
  });
  orchInfoBtn.addEventListener('mouseleave', () => {
    if (orchTipEl && orchTipEl.parentNode) orchTipEl.parentNode.removeChild(orchTipEl);
    orchTipEl = null;
  });
  orchRow.appendChild(orchInfoBtn);
  makeRow('Claude Opus 5.5 中 新', true);
  makeRow('Claude Sonnet 5.5 中 新', true);

  const usageBtn = doc.createElement('button');
  usageBtn.textContent = '查看用量';
  menu.appendChild(usageBtn);

  const upgradeBtn = doc.createElement('button');
  upgradeBtn.textContent = 'Upgrade to AI Ultra';
  menu.appendChild(upgradeBtn);

  doc.body.appendChild(menu);

  // Also add an effort-only submenu that MUST NOT be transformed
  const effortSub = doc.createElement('div');
  effortSub.setAttribute('role', 'menu');
  ['最低', '低', '中', '高', '超高'].forEach((lvl) => {
    const item = doc.createElement('button');
    item.setAttribute('role', 'menuitemradio');
    item.textContent = lvl;
    effortSub.appendChild(item);
  });
  doc.body.appendChild(effortSub);

  // Run detection + enhancement
  const found = api.findModelSelectorPopovers(doc);
  assert.equal(found.length, 1, 'Should detect model selector popover and ignore effort-only submenu');
  assert.equal(found[0].popover, menu);

  const cleanup = api.startRuntime();
  assert.equal(cleanupHooks.length >= 1, true);
  assert.equal(menu.getAttribute('data-ag-pt-host'), '1');
  assert.equal(menu.getAttribute('data-ag-pt-mode'), 'periodic');
  assert.equal(effortSub.hasAttribute('data-ag-pt-host'), false);

  const root = menu.querySelector('.ag-pt-root');
  assert.ok(root, 'Plugin UI root should be inserted');
  assert.equal(root.getAttribute('data-ag-plugin-ui'), '1');
  assert.equal(root.getAttribute('data-ag-no-i18n'), '1');

  // Default scale must be 1-18 compact mode with only 18 initial cells mounted and 0 axis nodes
  assert.equal(menu.getAttribute('data-ag-pt-scale'), 'compact');
  assert.equal(menu.querySelectorAll('.ag-pt-cell').length, 18, 'Default 1-18 view should mount 18 cells initially');
  assert.equal(menu.querySelectorAll('.ag-pt-axis-num').length, 0, 'Coordinate axes must remain lazily unmounted in initial 1-18 view');

  // Inspector renders watermark and status badge directly above specimen (not inside .ag-pt-insp-top)
  assert.ok(root.querySelector('.ag-pt-insp-watermark'), 'Inspector should render element watermark');
  const activeLeftCol = root.querySelector('.ag-pt-insp-left');
  assert.ok(activeLeftCol, 'Inspector should render .ag-pt-insp-left column');
  assert.ok(activeLeftCol.children[0].classList.contains('ag-pt-badge--status'), 'Status badge must be first child above specimen');
  assert.ok(activeLeftCol.children[1].classList.contains('ag-pt-insp-specimen'), 'Specimen must be second child below status badge');
  const activeSpecChildren = activeLeftCol.children[1].children;
  assert.ok(activeSpecChildren[2].classList.contains('ag-pt-insp-name'));
  assert.ok(activeSpecChildren[3].classList.contains('ag-pt-insp-mass'));
  assert.equal(activeSpecChildren[3].textContent, '20.180', 'Default Neon specimen must show 5-sig-fig mass right below name');
  assert.equal(root.querySelector('.ag-pt-insp-top .ag-pt-badge--status'), null, 'Status badge must be removed from .ag-pt-insp-top');

  // Footer untouched
  assert.equal(usageBtn.hasAttribute('data-ag-pt-native-row'), false);
  assert.equal(upgradeBtn.hasAttribute('data-ag-pt-native-row'), false);
  assert.equal(header.getAttribute('data-ag-pt-native-header'), '1');

  // Verify exactly 3 unlocked element tiles (H=1, C=6, Ne=10), 0 spans inside cells, and DIV tags on locked tiles
  const unlockedTiles = root.querySelectorAll('[data-ag-pt-unlocked="1"]');
  assert.equal(unlockedTiles.length, 3);
  const syms = unlockedTiles.map((t) => t.getAttribute('data-ag-pt-sym'));
  assert.deepEqual(syms, ['H', 'C', 'Ne']);
  for (const tile of unlockedTiles) {
    assert.equal(tile.tagName, 'BUTTON');
    assert.equal(tile.querySelectorAll('span').length, 0, 'Tile internals must avoid <span> to skip theme-patch overrides');
  }
  const heTile = root.querySelector('[data-ag-pt-z="2"]');
  assert.ok(heTile);
  assert.equal(heTile.tagName, 'DIV', 'Locked tiles should use light <div> instead of <button>');
  assert.equal(heTile.querySelectorAll('span').length, 0);
  // Delegated hover on locked tile updates inspector and renders Helium Bohr atom SVG with nucleus symbol + locked badge above specimen
  heTile.dispatchEvent({ type: 'mouseenter' });
  assert.ok(root.querySelector('.ag-pt-insp-model').textContent.includes('氦'));
  const heLeftCol = root.querySelector('.ag-pt-insp-left');
  assert.ok(heLeftCol && heLeftCol.children[0].classList.contains('ag-pt-badge--locked'));
  assert.ok(heLeftCol.children[1].classList.contains('ag-pt-insp-specimen'));
  assert.equal(root.querySelector('.ag-pt-insp-specimen .ag-pt-insp-mass').textContent, '4.0026');
  assert.equal(root.querySelector('.ag-pt-insp-top .ag-pt-badge--status'), null);
  const heAtomWrap = root.querySelector('.ag-pt-insp-watermark--atom');
  const heAtom = root.querySelector('.ag-pt-insp-watermark svg.ag-pt-atom-svg');
  assert.ok(heAtomWrap && heAtom, 'He inspector should render Bohr atom SVG');
  assert.equal(heAtom.getAttribute('data-ag-pt-atom-kind'), 'bohr');
  assert.equal(heAtom.getAttribute('data-ag-pt-shells'), '2');
  assert.equal(heAtom.getAttribute('data-ag-pt-nucleus-sym'), 'He');
  assert.equal(heAtom.querySelector('.ag-pt-atom-nuc-sym').textContent, 'He');

  const dockChips = root.querySelectorAll('.ag-pt-dock-chip');
  assert.equal(dockChips.length, 3);
  assert.deepEqual(
    dockChips.map((c) => c.getAttribute('data-ag-pt-family')),
    ['orchestrator', 'claude', 'claude'],
    'Dock chips must expose model family attributes for brand accents'
  );
  // Hovering Orchestrator chip probes native tooltip and renders dual-model formula watermark (Ne_X+H_L)
  dockChips[0].dispatchEvent({ type: 'mouseenter' });
  const orchFormulaWm = root.querySelector('.ag-pt-insp-watermark--formula');
  assert.ok(orchFormulaWm, 'Orchestrator inspector should render chemical-formula watermark');
  assert.equal(orchFormulaWm.getAttribute('data-ag-pt-formula'), 'Ne_X+H_L');
  assert.deepEqual(
    orchFormulaWm.querySelectorAll('.ag-pt-wm-sym').map((s) => s.textContent),
    ['Ne', 'H']
  );
  assert.deepEqual(
    orchFormulaWm.querySelectorAll('.ag-pt-wm-sub').map((s) => s.textContent),
    ['X', 'L']
  );
  assert.equal(orchFormulaWm.querySelector('.ag-pt-wm-plus').textContent, '+');
  assert.equal(orchTipEl, null, 'Probed native offload tooltip must be dismissed cleanly after harvest');
  assert.equal(root.querySelector('.ag-pt-insp-watermark svg.ag-pt-atom-svg'), null);

  // Hovering standalone Claude Opus / Sonnet chips renders model name without "Claude " prefix in bottom-right
  dockChips[1].dispatchEvent({ type: 'mouseenter' });
  const claudeLeftCol = root.querySelector('.ag-pt-insp-left');
  assert.ok(claudeLeftCol && claudeLeftCol.children[0].classList.contains('ag-pt-badge--unlocked'));
  assert.equal(root.querySelector('.ag-pt-insp-specimen .ag-pt-insp-mass'), null, 'Non-element Claude specimen must not show atomic mass');
  assert.equal(root.querySelector('.ag-pt-insp-top .ag-pt-badge--status'), null);
  const claudeTextWm = root.querySelector('.ag-pt-insp-watermark--text');
  assert.ok(claudeTextWm, 'Non-element Claude inspector should render stripped model name watermark');
  assert.equal(claudeTextWm.textContent, 'Opus 5.5');
  assert.equal(root.querySelector('.ag-pt-insp-watermark svg.ag-pt-atom-svg'), null);
  dockChips[2].dispatchEvent({ type: 'mouseenter' });
  assert.equal(root.querySelector('.ag-pt-insp-watermark--text').textContent, 'Sonnet 5.5');

  // Clicking Ne tile forwards click via gridEl delegation to native Gemini 4 Neon row and activates proxy rect
  const hTile = root.querySelector('[data-ag-pt-z="1"]');
  assert.ok(hTile);
  hTile.dispatchEvent({ type: 'mouseenter' });
  assert.equal(root.querySelector('.ag-pt-insp-specimen .ag-pt-insp-mass').textContent, '1.0080');
  const neTile = root.querySelector('[data-ag-pt-z="10"]');
  assert.ok(neTile);
  neTile.dispatchEvent({ type: 'mouseenter' });
  const neAtomWrap = root.querySelector('.ag-pt-insp-watermark--atom');
  const neAtom = root.querySelector('.ag-pt-insp-watermark svg.ag-pt-atom-svg');
  assert.ok(neAtomWrap.classList.contains('is-unlocked'));
  assert.equal(neAtom.getAttribute('data-ag-pt-atom-kind'), 'bohr');
  assert.equal(neAtom.getAttribute('data-ag-pt-shells'), '2-8');
  assert.equal(neAtom.getAttribute('data-ag-pt-nucleus-sym'), 'Ne');
  assert.equal(neAtom.querySelector('.ag-pt-atom-nuc-sym').textContent, 'Ne');
  assert.equal(root.querySelectorAll('.ag-pt-insp-hint kbd.ag-pt-kbd').length, 2, 'Submenu-capable element should render 2 <kbd> keycaps');
  neTile._rect = { left: 420, top: 180, width: 34, height: 38, right: 454, bottom: 218 };
  menu._rect = { left: 100, top: 100, width: 680, height: 420, right: 780, bottom: 520 };
  neTile.click();

  assert.equal(clickedLog.length, 1);
  assert.equal(clickedLog[0], 'Gemini 4 Neon 中 新');
  assert.equal(neonRow.getAttribute('data-ag-pt-proxy-active'), '1');
  assert.equal(neonRow.style.getPropertyValue('--ag-pt-proxy-left'), '320px');

  // Switch to list mode and back IN-PLACE without rebuilding .ag-pt-root
  menu.querySelector('[data-ag-pt-action="view-list"]').click();
  assert.equal(menu.getAttribute('data-ag-pt-mode'), 'list');
  assert.equal(menu.querySelector('.ag-pt-root'), root, 'view-list must mutate in-place');
  menu.querySelector('[data-ag-pt-action="view-periodic"]').click();
  assert.equal(menu.getAttribute('data-ag-pt-mode'), 'periodic');
  assert.equal(menu.querySelector('.ag-pt-root'), root, 'view-periodic must mutate in-place');

  // Switch to full 1-118 mode IN-PLACE: mounts remaining 100 cached extended cells (.ag-pt-ext)
  menu.querySelector('[data-ag-pt-action="scale-full"]').click();
  assert.equal(menu.getAttribute('data-ag-pt-scale'), 'full');
  assert.equal(menu.querySelector('.ag-pt-root'), root, 'scale-full must mutate in-place without rebuilding rootEl');
  const fullCells = menu.querySelectorAll('.ag-pt-cell');
  assert.equal(fullCells.length, 118, 'Full 1-118 view should display all 118 elements');
  assert.equal(menu.querySelectorAll('.ag-pt-cell.ag-pt-ext').length, 100, 'Rows 4-10 must be tagged .ag-pt-ext');
  assert.equal(menu.querySelectorAll('.ag-pt-group-axis .ag-pt-axis-num').length, 18, 'Group axis must mount 1..18 in full view');
  assert.equal(menu.querySelectorAll('.ag-pt-period-axis .ag-pt-axis-num').length, 7, 'Period axis must mount 1..7 in full view');

  // Switch back to 1-18 compact IN-PLACE: retains cached extended DOM nodes (hidden by CSS) for zero-work re-toggle
  menu.querySelector('[data-ag-pt-action="scale-compact"]').click();
  assert.equal(menu.getAttribute('data-ag-pt-scale'), 'compact');
  assert.equal(menu.querySelector('.ag-pt-root'), root, 'scale-compact must mutate in-place');
  assert.equal(menu.querySelector('.ag-pt-grid').getAttribute('data-ag-pt-max-row'), '3');
  assert.equal(menu.querySelectorAll('.ag-pt-cell').length, 118, 'Cached extended nodes stay mounted and hidden via CSS');
  menu.querySelector('[data-ag-pt-action="scale-full"]').click();
  assert.equal(menu.querySelectorAll('.ag-pt-cell').length, 118, 'Re-expanding must reuse existing nodes without duplicates');

  // Duplicate element model preserves secondary variant in dock + heavy element auto-expands compact mode
  makeRow('Gemini 4.5 Neon', true);
  makeRow('Gemini 5 Gold', true);
  const found2 = api.findModelSelectorPopovers(doc);
  api.enhancePopover(menu, found2[0].rows, { viewMode: 'periodic', scaleMode: 'compact' });
  assert.equal(menu.querySelectorAll('.ag-pt-dock-chip').length, 4, 'Duplicate Neon row preserved in dock');
  const goldCell = menu.querySelector('[data-ag-pt-z="79"]');
  assert.ok(goldCell, 'Compact mode auto-expands up to Period 6 so Gold (z=79) stays visible');
  assert.equal(goldCell.classList.contains('ag-pt-ext'), false, 'Heavy unlocked Gold cell must not be hidden by .ag-pt-ext');

  // Verify Claude + Element Orchestrator renders Opus_H+H_M formula
  const orchOpusRow = makeRow('Orchestrator Claude Opus 5.5 High + Gemini 4 Hydrogen Medium', false, false);
  api.enhancePopover(menu, api.findModelSelectorPopovers(doc)[0].rows, { viewMode: 'periodic', scaleMode: 'compact' });
  const opusOrchChip = menu.querySelectorAll('.ag-pt-dock-chip')[1];
  opusOrchChip.dispatchEvent({ type: 'mouseenter' });
  const opusFormula = menu.querySelector('.ag-pt-insp-watermark--formula');
  assert.equal(opusFormula.getAttribute('data-ag-pt-formula'), 'Opus_H+H_M');
  assert.deepEqual(
    opusFormula.querySelectorAll('.ag-pt-wm-sym').map((s) => s.textContent),
    ['Opus', 'H']
  );
  assert.deepEqual(
    opusFormula.querySelectorAll('.ag-pt-wm-sub').map((s) => s.textContent),
    ['H', 'M']
  );
  orchOpusRow.parentNode.removeChild(orchOpusRow);

  // Cleanup removes all plugin nodes, attributes, and inline translate
  menu.style.setProperty('translate', '-12px 0px');
  cleanup();
  assert.equal(menu.querySelector('.ag-pt-root'), null);
  assert.equal(menu.hasAttribute('data-ag-pt-host'), false);
  assert.equal(menu.style.getPropertyValue('translate'), '');
  assert.equal(neonRow.hasAttribute('data-ag-pt-native-row'), false);
  assert.equal(header.hasAttribute('data-ag-pt-native-header'), false);
  assert.equal(sandbox.__ag_periodic_picker_cleanup, undefined);

  // Verify nested <span> extraction (React flex-gap badges without whitespace text nodes)
  const spanRow = doc.createElement('button');
  spanRow.setAttribute('role', 'menuitem');
  const s1 = doc.createElement('span');
  s1.textContent = 'Gemini 4 Argon';
  const s2 = doc.createElement('span');
  s2.textContent = '高';
  const s3 = doc.createElement('span');
  s3.textContent = '新';
  spanRow.appendChild(s1);
  spanRow.appendChild(s2);
  spanRow.appendChild(s3);
  const spanMenu = doc.createElement('div');
  spanMenu.setAttribute('role', 'menu');
  spanMenu.appendChild(spanRow);
  const spanRow2 = doc.createElement('button');
  spanRow2.setAttribute('role', 'menuitem');
  spanRow2.textContent = 'Claude Opus 5.5';
  spanMenu.appendChild(spanRow2);
  doc.body.appendChild(spanMenu);
  const spanFound = api.findModelSelectorPopovers(doc);
  assert.equal(spanFound.length, 2);
  const argonEntry = spanFound[1].rows.find((r) => r.parsed.element?.sym === 'Ar');
  assert.ok(argonEntry, 'Should parse nested span badges into Argon element');
  assert.equal(argonEntry.parsed.effort, '高');
  assert.equal(argonEntry.parsed.isNew, true);
});

test('Regression: nested outer popover shell + popper wrapper marking, mode sync, trailing SVG exclusion, and full cleanup', () => {
  const { doc } = createDomMock();
  const { api } = loadRuntimeWithContext({
    document: doc,
    window: {
      innerWidth: 1280,
      innerHeight: 800,
      addEventListener() {},
      removeEventListener() {}
    }
  });

  const portalRoot = doc.createElement('div');
  portalRoot.setAttribute('data-portal-root', '');
  portalRoot._rect = { left: 0, top: 0, width: 0, height: 0, right: 0, bottom: 0 };
  const popper = doc.createElement('div');
  popper.setAttribute('data-radix-popper-content-wrapper', '');
  const shell = doc.createElement('div');
  shell.setAttribute('class', 'native-outer-shell');
  const innerMenu = doc.createElement('div');
  innerMenu.setAttribute('role', 'menu');

  // Row 1: Orchestrator with NO leading SVG, only a trailing ⓘ info SVG
  const orchRow = doc.createElement('button');
  orchRow.setAttribute('role', 'menuitem');
  const orchSpan = doc.createElement('span');
  orchSpan.textContent = '编排器 Gemini 4 Neon · 超高 新';
  const infoSvg = doc.createElement('svg');
  infoSvg.setAttribute('data-test-marker', 'info-circle');
  infoSvg.innerHTML = '<circle cx="12" cy="12" r="10"/><path d="M12 16v-4"/><path d="M12 8h.01"/>';
  orchRow.appendChild(orchSpan);
  orchRow.appendChild(infoSvg);
  innerMenu.appendChild(orchRow);

  // Row 2: Claude with NO leading SVG, only a trailing > chevron SVG (without lucide-chevron class)
  const claudeRow = doc.createElement('button');
  claudeRow.setAttribute('role', 'menuitem');
  const claudeSpan = doc.createElement('span');
  claudeSpan.textContent = 'Claude Opus 5.5 中 新';
  const trailingChevron = doc.createElement('svg');
  trailingChevron.setAttribute('data-test-marker', 'trailing-chevron');
  trailingChevron.innerHTML = '<path d="M9 18l6-6-6-6"/>';
  claudeRow.appendChild(claudeSpan);
  claudeRow.appendChild(trailingChevron);
  innerMenu.appendChild(claudeRow);

  // Row 3: Gemini 4 Neon with a REAL leading brand SVG + trailing info SVG
  const neonRow = doc.createElement('button');
  neonRow.setAttribute('role', 'menuitem');
  const leadingBrand = doc.createElement('svg');
  leadingBrand.setAttribute('data-test-marker', 'gemini-brand');
  leadingBrand.innerHTML = '<path d="M8 1l2 5 5 2-5 2-2 5-2-5-5-2 5-2z"/>';
  const neonSpan = doc.createElement('span');
  neonSpan.textContent = 'Gemini 4 Neon 中 新';
  const neonInfo = doc.createElement('svg');
  neonInfo.setAttribute('data-test-marker', 'info-circle');
  neonInfo.innerHTML = '<circle cx="12" cy="12" r="10"/><path d="M12 16v-4"/><path d="M12 8h.01"/>';
  neonRow.appendChild(leadingBrand);
  neonRow.appendChild(neonSpan);
  neonRow.appendChild(neonInfo);
  innerMenu.appendChild(neonRow);

  shell.appendChild(innerMenu);
  popper.appendChild(shell);
  portalRoot.appendChild(popper);
  doc.body.appendChild(portalRoot);

  // Also add a closed/hidden popover that MUST be ignored by findModelSelectorPopovers
  const closedMenu = doc.createElement('div');
  closedMenu.setAttribute('role', 'menu');
  closedMenu.setAttribute('data-state', 'closed');
  const cRow1 = doc.createElement('button');
  cRow1.setAttribute('role', 'menuitem');
  cRow1.textContent = 'Gemini 4 Neon';
  const cRow2 = doc.createElement('button');
  cRow2.setAttribute('role', 'menuitem');
  cRow2.textContent = 'Claude Opus 5.5';
  closedMenu.appendChild(cRow1);
  closedMenu.appendChild(cRow2);
  doc.body.appendChild(closedMenu);

  const ariaHiddenWrapper = doc.createElement('div');
  ariaHiddenWrapper.setAttribute('aria-hidden', 'true');
  const hiddenMenu = doc.createElement('div');
  hiddenMenu.setAttribute('role', 'menu');
  const hRow1 = doc.createElement('button');
  hRow1.setAttribute('role', 'menuitem');
  hRow1.textContent = 'Gemini 4 Carbon';
  const hRow2 = doc.createElement('button');
  hRow2.setAttribute('role', 'menuitem');
  hRow2.textContent = 'Claude Sonnet 5.5';
  hiddenMenu.appendChild(hRow1);
  hiddenMenu.appendChild(hRow2);
  ariaHiddenWrapper.appendChild(hiddenMenu);
  doc.body.appendChild(ariaHiddenWrapper);

  assert.equal(api.findModelSelectorPopovers(doc).length, 1, 'Closed and aria-hidden popovers must be ignored');

  const cleanup = api.startRuntime();

  // Portal root must remain completely untouched
  assert.equal(portalRoot.hasAttribute('data-ag-pt-shell'), false);
  assert.equal(portalRoot.hasAttribute('data-ag-pt-popper'), false);
  assert.equal(portalRoot.hasAttribute('data-ag-pt-clamp-target'), false);
  assert.equal(portalRoot.hasAttribute('data-ag-pt-mode'), false);

  // Shell & Popper & Host attributes set & synced; outermost inner shell gets clamp-target so footer moves with table
  assert.equal(innerMenu.getAttribute('data-ag-pt-host'), '1');
  assert.equal(innerMenu.getAttribute('data-ag-pt-mode'), 'periodic');
  assert.equal(innerMenu.hasAttribute('data-ag-pt-clamp-target'), false);

  assert.equal(shell.getAttribute('data-ag-pt-shell'), '1');
  assert.equal(shell.getAttribute('data-ag-pt-mode'), 'periodic');
  assert.equal(shell.getAttribute('data-ag-pt-clamp-target'), '1');

  assert.equal(popper.getAttribute('data-ag-pt-popper'), '1');
  assert.equal(popper.getAttribute('data-ag-pt-mode'), 'periodic');
  assert.equal(popper.hasAttribute('data-ag-pt-shell'), false);
  assert.equal(popper.hasAttribute('data-ag-pt-clamp-target'), false);

  // Verify non-Radix position:fixed popper inside a 0x0 portal root
  const portalRoot2 = doc.createElement('div');
  portalRoot2.setAttribute('data-portal-root-2', '');
  portalRoot2._rect = { left: 0, top: 0, width: 0, height: 0, right: 0, bottom: 0 };
  const fixedPopper = doc.createElement('div');
  fixedPopper.style.setProperty('position', 'fixed');
  const fixedMenu = doc.createElement('div');
  fixedMenu.setAttribute('role', 'menu');
  const fRow1 = doc.createElement('button');
  fRow1.setAttribute('role', 'menuitem');
  fRow1.textContent = 'Gemini 4 Hydrogen';
  const fRow2 = doc.createElement('button');
  fRow2.setAttribute('role', 'menuitem');
  fRow2.textContent = 'Claude Opus 5.5';
  fixedMenu.appendChild(fRow1);
  fixedMenu.appendChild(fRow2);
  fixedPopper.appendChild(fixedMenu);
  portalRoot2.appendChild(fixedPopper);
  doc.body.appendChild(portalRoot2);

  api.enhancePopover(fixedMenu, api.findModelSelectorPopovers(portalRoot2)[0].rows, {
    viewMode: 'periodic',
    scaleMode: 'full'
  });
  assert.equal(portalRoot2.hasAttribute('data-ag-pt-shell'), false);
  assert.equal(portalRoot2.hasAttribute('data-ag-pt-popper'), false);
  assert.equal(fixedPopper.getAttribute('data-ag-pt-popper'), '1');
  assert.equal(fixedMenu.getAttribute('data-ag-pt-host'), '1');
  assert.equal(fixedMenu.getAttribute('data-ag-pt-clamp-target'), '1');

  // Verify mode switch syncs across popper, shell, and innerMenu
  innerMenu.querySelector('[data-ag-pt-action="view-list"]').click();
  assert.equal(innerMenu.getAttribute('data-ag-pt-mode'), 'list');
  assert.equal(shell.getAttribute('data-ag-pt-mode'), 'list');
  assert.equal(popper.getAttribute('data-ag-pt-mode'), 'list');

  innerMenu.querySelector('[data-ag-pt-action="view-periodic"]').click();
  assert.equal(shell.getAttribute('data-ag-pt-mode'), 'periodic');
  assert.equal(popper.getAttribute('data-ag-pt-mode'), 'periodic');

  // Verify trailing ⓘ and > SVGs were NEVER cloned onto dock chips
  const dockSvgs = innerMenu.querySelectorAll('.ag-pt-dock-chip svg');
  assert.equal(dockSvgs.length, 2, 'Both dock chips should have clean fallback brand SVGs');
  for (const svg of dockSvgs) {
    assert.equal(svg.getAttribute('data-test-marker'), null, 'Must not clone trailing info or chevron SVG');
  }

  // Verify leading brand SVG WAS cloned on Gemini 4 Neon Inspector card
  const neTile = innerMenu.querySelector('[data-ag-pt-z="10"]');
  assert.ok(neTile);
  assert.equal(neTile.querySelector('.ag-pt-cell-newtag'), null, 'Cell must not have overlapping newtag');
  neTile.dispatchEvent({ type: 'mouseenter' });
  const inspBrandSvg = innerMenu.querySelector('.ag-pt-insp-brand svg');
  assert.ok(inspBrandSvg);
  assert.equal(inspBrandSvg.getAttribute('data-test-marker'), 'gemini-brand');

  // Cleanup strips all shell, popper, clamp-target, host, and mode attributes
  cleanup();
  assert.equal(shell.hasAttribute('data-ag-pt-shell'), false);
  assert.equal(shell.hasAttribute('data-ag-pt-mode'), false);
  assert.equal(shell.hasAttribute('data-ag-pt-clamp-target'), false);
  assert.equal(popper.hasAttribute('data-ag-pt-popper'), false);
  assert.equal(popper.hasAttribute('data-ag-pt-mode'), false);
  assert.equal(innerMenu.hasAttribute('data-ag-pt-host'), false);
  assert.equal(innerMenu.hasAttribute('data-ag-pt-mode'), false);
  assert.equal(innerMenu.hasAttribute('data-ag-pt-clamp-target'), false);
});

test('Right-click secondary effort menu: formats tile effort, harvests native submenu, locks inspector hover, forwards effort click, and cleans up', () => {
  const { doc } = createDomMock();
  const { api } = loadRuntimeWithContext({
    document: doc,
    window: {
      innerWidth: 1280,
      innerHeight: 800,
      addEventListener() {},
      removeEventListener() {}
    }
  });

  // 1. Short tile effort formatting
  assert.equal(api.formatTileEffort('Medium', 'zh'), '中');
  assert.equal(api.formatTileEffort('Medium', 'en'), 'Med');
  assert.equal(api.formatTileEffort('Extra High', 'zh'), '超高');
  assert.equal(api.formatTileEffort('Extra High', 'en'), 'XH');
  assert.equal(api.formatTileEffort('Minimal', 'zh'), '最低');
  assert.equal(api.formatTileEffort('Minimal', 'en'), 'Min');
  assert.equal(api.formatTileEffort('Low', 'zh'), '低');
  assert.equal(api.formatTileEffort('High', 'en'), 'Hi');

  // 2. Build realistic native model popover where click selects directly & hover opens effort submenu
  const menu = doc.createElement('div');
  menu.setAttribute('role', 'menu');

  let directClicks = 0;
  let hoverOpens = 0;
  let pickedEffort = null;
  let subPortalRoot = null;
  let subPopper = null;
  let subShell = null;
  let nativeSubEl = null;

  const neonRow = doc.createElement('button');
  neonRow.setAttribute('role', 'menuitem');
  neonRow.setAttribute('aria-haspopup', 'menu');
  neonRow.textContent = 'Gemini 4 Neon Medium 新';
  neonRow.addEventListener('click', () => {
    directClicks++;
  });
  neonRow.addEventListener('pointerenter', () => {
    hoverOpens++;
    if (nativeSubEl && nativeSubEl.isConnected) return;
    subPortalRoot = doc.createElement('div');
    subPortalRoot.setAttribute('data-sub-portal-root', '');
    subPortalRoot._rect = { left: 0, top: 0, width: 0, height: 0, right: 0, bottom: 0 };
    subPopper = doc.createElement('div');
    subPopper.setAttribute('data-radix-popper-content-wrapper', '');
    subPopper._rect = { left: 820, top: 510, width: 140, height: 160, right: 960, bottom: 670 };
    subShell = doc.createElement('div');
    subShell.setAttribute('class', 'native-sub-shell');
    subShell._rect = { left: 820, top: 510, width: 140, height: 160, right: 960, bottom: 670 };
    nativeSubEl = doc.createElement('div');
    nativeSubEl.setAttribute('role', 'menu');
    ['最低', '低', '中', '高', '超高'].forEach((lvl) => {
      const opt = doc.createElement('button');
      opt.setAttribute('role', 'menuitemradio');
      if (lvl === '中') opt.setAttribute('aria-checked', 'true');
      opt.textContent = lvl;
      opt.addEventListener('click', () => {
        pickedEffort = lvl;
      });
      nativeSubEl.appendChild(opt);
    });
    subShell.appendChild(nativeSubEl);
    subPopper.appendChild(subShell);
    subPortalRoot.appendChild(subPopper);
    doc.body.appendChild(subPortalRoot);
  });

  const carbonRow = doc.createElement('button');
  carbonRow.setAttribute('role', 'menuitem');
  carbonRow.setAttribute('aria-haspopup', 'menu');
  carbonRow.textContent = 'Gemini 4 Carbon Medium 新';

  const listWrapper = doc.createElement('div');
  listWrapper.setAttribute('class', 'native-scroll-list');
  listWrapper.appendChild(neonRow);
  listWrapper.appendChild(carbonRow);
  menu.appendChild(listWrapper);
  doc.body.appendChild(menu);

  const cleanup = api.startRuntime();

  // Nested list wrapper between rootEl and popoverEl must be marked to disable overflow clipping in periodic mode
  assert.equal(listWrapper.getAttribute('data-ag-pt-list-parent'), '1');
  assert.equal(listWrapper.getAttribute('data-ag-pt-mode'), 'periodic');

  // Tile shows compact effort label '中' instead of 'Medium'
  const neTile = menu.querySelector('[data-ag-pt-z="10"]');
  const cTile = menu.querySelector('[data-ag-pt-z="6"]');
  assert.ok(neTile && cTile);
  assert.equal(neTile.querySelector('.ag-pt-cell-effort').textContent, '中');

  // Left-click selects model directly without opening effort menu
  neTile.click();
  assert.equal(directClicks, 1);
  assert.equal(doc.querySelector('.ag-pt-effort-menu'), null);

  // Simulate Chuanban custom context menu already present when user right-clicks Ne
  const chuanbanCm = doc.createElement('div');
  chuanbanCm.setAttribute('id', 'ag-custom-context-menu');
  doc.body.appendChild(chuanbanCm);

  let prevented = false;
  neTile.dispatchEvent({
    type: 'contextmenu',
    clientX: 460,
    clientY: 220,
    preventDefault() {
      prevented = true;
    },
    stopPropagation() {},
    stopImmediatePropagation() {}
  });

  assert.equal(prevented, true, 'Right-click must prevent default context menu');
  assert.equal(doc.getElementById('ag-custom-context-menu'), null, 'Must dismiss Chuanban context menu');
  assert.equal(directClicks, 1, 'Right-click must NOT trigger direct left-click selection');
  assert.equal(hoverOpens >= 1, true, 'Right-click must trigger native hover submenu');

  const effortMenu = doc.querySelector('.ag-pt-effort-menu');
  assert.ok(effortMenu, 'Secondary effort menu must mount inside rootEl/popover');
  assert.equal(menu.contains(effortMenu), true, 'Effort menu MUST be inside popoverEl to satisfy Radix DismissableLayer');
  assert.equal(effortMenu.parentElement.classList.contains('ag-pt-root'), true);
  assert.equal(effortMenu.getAttribute('data-ag-plugin-ui'), '1');
  assert.equal(nativeSubEl.getAttribute('data-ag-pt-native-sub'), '1', 'Native submenu should be visually hidden');
  assert.equal(subShell.getAttribute('data-ag-pt-native-sub'), '1', 'Native submenu shell wrapper must be click-through');
  assert.equal(
    subPopper.getAttribute('data-ag-pt-native-sub-popper'),
    '1',
    'Native submenu popper wrapper must be click-through and pushed behind'
  );
  assert.equal(subPortalRoot.hasAttribute('data-ag-pt-native-sub'), false, '0x0 portal root must never be marked');
  assert.equal(subPortalRoot.hasAttribute('data-ag-pt-native-sub-popper'), false, '0x0 portal root must never be marked');

  const effortButtons = effortMenu.querySelectorAll('.ag-pt-effort-item');
  assert.equal(effortButtons.length, 5, 'Should render all 5 harvested effort options');
  assert.equal(effortButtons[2].classList.contains('is-active'), true, 'Current effort (中) should be marked active');
  assert.equal(effortMenu.querySelectorAll('.ag-pt-effort-bar').length, 0, 'Old signal-tower bars must be removed');
  assert.deepEqual(
    effortButtons.map((btn) => btn.querySelectorAll('.ag-pt-effort-pip.is-on').length),
    [1, 1, 2, 3, 4],
    'Effort options must display 4 quantum orbital pips matching 最低/低/中/高/超高'
  );
  for (const btn of effortButtons) {
    assert.ok(btn.children[0].classList.contains('ag-pt-effort-item-main'), 'Label group must stay flush left');
    assert.ok(btn.children[btn.children.length - 1].classList.contains('ag-pt-effort-pips'), 'Orbital pips must sit on the far right');
  }

  // Verify hover/pointermove inside effortMenu or root while effortMenuOpen does NOT bubble to menu
  let leakedMoveToMenu = 0;
  menu.addEventListener('pointermove', () => {
    leakedMoveToMenu++;
  });
  effortMenu.dispatchEvent({ type: 'pointermove', bubbles: true });
  effortButtons[2].dispatchEvent({ type: 'pointermove', bubbles: true });
  cTile.dispatchEvent({ type: 'pointermove', bubbles: true });
  assert.equal(leakedMoveToMenu, 0, 'pointermove while effortMenuOpen must NOT bubble to Radix menu');

  // While effort menu is open, hovering Carbon must NOT overwrite Inspector Card
  cTile.dispatchEvent({ type: 'mouseenter' });
  assert.equal(menu.querySelector('.ag-pt-insp-model').textContent, 'Gemini 4 Neon');

  // Simulate Radix DismissableLayer outside-click check in capture phase on documentElement:
  // Any click outside both menu and its nativeSubEl branch unmounts them!
  let dismissedByRadix = false;
  const dismissLayerCheck = (ev) => {
    if (!menu.contains(ev.target) && !nativeSubEl.contains(ev.target)) {
      dismissedByRadix = true;
      if (nativeSubEl.parentNode) nativeSubEl.parentNode.removeChild(nativeSubEl);
      if (menu.parentNode) menu.parentNode.removeChild(menu);
    }
  };
  doc.documentElement.addEventListener('pointerdown', dismissLayerCheck, true);
  doc.documentElement.addEventListener('mousedown', dismissLayerCheck, true);

  // Also test Radix-style native option where pointerup itself triggers click() -> must fire EXACTLY ONCE!
  let radixPickedCount = 0;
  const nativeMediumOpt = nativeSubEl.querySelectorAll('[role="menuitemradio"]')[2];
  nativeMediumOpt.addEventListener('pointerup', () => {
    nativeMediumOpt.click();
  });
  nativeMediumOpt.addEventListener('click', () => {
    radixPickedCount++;
  });

  // Simulate realistic pointer sequence on 中 inside .ag-pt-effort-menu; mousedown must preventDefault() to avoid stealing focus
  let mousedownPrevented = false;
  effortButtons[2].dispatchEvent({ type: 'pointerdown', bubbles: true });
  effortButtons[2].dispatchEvent({
    type: 'mousedown',
    bubbles: true,
    preventDefault() {
      mousedownPrevented = true;
    }
  });
  effortButtons[2].dispatchEvent({ type: 'pointerup', bubbles: true });
  effortButtons[2].click();

  doc.documentElement.removeEventListener('pointerdown', dismissLayerCheck, true);
  doc.documentElement.removeEventListener('mousedown', dismissLayerCheck, true);

  assert.equal(mousedownPrevented, true, 'Effort item mousedown must preventDefault() so Radix submenu does not blur/unmount');
  assert.equal(dismissedByRadix, false, 'Clicking inside .ag-pt-effort-menu must NOT trigger Radix outside-click dismissal');
  assert.equal(pickedEffort, '中');
  assert.equal(radixPickedCount, 1, 'Radix option click must fire EXACTLY ONCE even when pointerup triggers click()');
  assert.equal(doc.querySelector('.ag-pt-effort-menu'), null);
  assert.equal(nativeSubEl.hasAttribute('data-ag-pt-native-sub'), false);
  assert.equal(subShell.hasAttribute('data-ag-pt-native-sub'), false);
  assert.equal(subPopper.hasAttribute('data-ag-pt-native-sub-popper'), false);

  // Test auto-reopen fallback when nativeSubEl unmounts before click fires on effort button
  neTile.dispatchEvent({
    type: 'contextmenu',
    clientX: 460,
    clientY: 220,
    preventDefault() {},
    stopPropagation() {},
    stopImmediatePropagation() {}
  });
  const effortButtonsReopen = doc.querySelector('.ag-pt-effort-menu').querySelectorAll('.ag-pt-effort-item');
  if (subPortalRoot.parentNode) subPortalRoot.parentNode.removeChild(subPortalRoot);
  effortButtonsReopen[3].click();
  assert.equal(pickedEffort, '高', 'Auto-reopen fallback must still pick 高 when nativeSubEl unmounted mid-click');
  assert.equal(doc.querySelector('.ag-pt-effort-menu'), null);

  // Also verify clicking 超高 (plain onClick button without pointerup->click) still fires once
  neTile.dispatchEvent({
    type: 'contextmenu',
    clientX: 460,
    clientY: 220,
    preventDefault() {},
    stopPropagation() {},
    stopImmediatePropagation() {}
  });
  const effortButtons2 = doc.querySelector('.ag-pt-effort-menu').querySelectorAll('.ag-pt-effort-item');
  effortButtons2[4].click();
  assert.equal(pickedEffort, '超高');
  assert.equal(doc.querySelector('.ag-pt-effort-menu'), null);

  // Edge-flip test 1 (compact 1-18 near far-right edge, matching Ne at col 18):
  // rootEl = 688x235 at (340, 450); right-clicking at (995, 555) must flip LEFT and stay inside rootEl vertically
  const rootEl = menu.querySelector('.ag-pt-root');
  rootEl._rect = { left: 340, top: 450, width: 688, height: 235, right: 1028, bottom: 685 };
  neTile.dispatchEvent({
    type: 'contextmenu',
    clientX: 995,
    clientY: 555,
    preventDefault() {},
    stopPropagation() {},
    stopImmediatePropagation() {}
  });
  const compactEdgeMenu = doc.querySelector('.ag-pt-effort-menu');
  assert.ok(compactEdgeMenu);
  const compactLeft = parseInt(compactEdgeMenu.style.getPropertyValue('left'), 10);
  const compactTop = parseInt(compactEdgeMenu.style.getPropertyValue('top'), 10);
  assert.ok(compactLeft < 995 - 340, `Expected menu to flip left of cursor, got left=${compactLeft}`);
  assert.ok(compactLeft >= 6 && compactLeft + 196 <= 688 - 6, `Expected menu horizontally inside rootEl, got left=${compactLeft}`);
  assert.ok(compactTop >= 6 && compactTop + 176 <= 235 - 6, `Expected menu vertically inside compact rootEl, got top=${compactTop}`);

  // Edge-flip test 2 (full mode bottom-right corner): must flip BOTH left and above cursor
  rootEl._rect = { left: 340, top: 200, width: 688, height: 520, right: 1028, bottom: 720 };
  neTile.dispatchEvent({
    type: 'contextmenu',
    clientX: 980,
    clientY: 690,
    preventDefault() {},
    stopPropagation() {},
    stopImmediatePropagation() {}
  });
  const fullCornerMenu = doc.querySelector('.ag-pt-effort-menu');
  assert.ok(fullCornerMenu);
  const cornerLeft = parseInt(fullCornerMenu.style.getPropertyValue('left'), 10);
  const cornerTop = parseInt(fullCornerMenu.style.getPropertyValue('top'), 10);
  assert.ok(cornerLeft >= 6 && cornerLeft + 196 <= 688 - 6, `Expected corner menu flipped left inside rootEl, got left=${cornerLeft}`);
  assert.ok(cornerTop >= 6 && cornerTop + 176 <= 690 - 200, `Expected corner menu flipped above cursor, got top=${cornerTop}`);

  // Switching to list mode restores listWrapper's mode attribute
  menu.querySelector('[data-ag-pt-action="view-list"]').click();
  assert.equal(listWrapper.getAttribute('data-ag-pt-mode'), 'list');
  menu.querySelector('[data-ag-pt-action="view-periodic"]').click();
  assert.equal(listWrapper.getAttribute('data-ag-pt-mode'), 'periodic');

  // Re-open effort menu and verify cleanup() removes it and list-parent attributes cleanly
  menu.querySelector('[data-ag-pt-z="10"]').dispatchEvent({
    type: 'contextmenu',
    clientX: 460,
    clientY: 220,
    preventDefault() {},
    stopPropagation() {},
    stopImmediatePropagation() {}
  });
  assert.ok(doc.querySelector('.ag-pt-effort-menu'));
  cleanup();
  assert.equal(doc.querySelector('.ag-pt-effort-menu'), null);
  assert.equal(nativeSubEl.hasAttribute('data-ag-pt-native-sub'), false);
  assert.equal(subShell.hasAttribute('data-ag-pt-native-sub'), false);
  assert.equal(subPopper.hasAttribute('data-ag-pt-native-sub-popper'), false);
  assert.equal(listWrapper.hasAttribute('data-ag-pt-list-parent'), false);
  assert.equal(listWrapper.hasAttribute('data-ag-pt-mode'), false);
});

test('Installer CLI: install, idempotency, status, backup preservation, and clean uninstall', () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'ag-pt-test-'));
  const origJs = '// user rainbow border\nconsole.log("user-custom-js");\n';
  const origCss = '/* user custom css */\n.my-custom-rule { color: red; }\n';
  const customJsPath = path.join(tmpDir, 'custom.js');
  const customCssPath = path.join(tmpDir, 'custom.css');
  const configPath = path.join(tmpDir, 'config.json');

  try {
    fs.writeFileSync(customJsPath, origJs, 'utf8');
    fs.writeFileSync(customCssPath, origCss, 'utf8');
    fs.writeFileSync(
      configPath,
      JSON.stringify({ enabled: true, modules: { customJs: true, customCss: true } }),
      'utf8'
    );

    // 1. First install
    const out1 = JSON.parse(
      execFileSync(process.execPath, [INSTALL_MJS_PATH, 'install', '--target-dir', tmpDir, '--json'], {
        encoding: 'utf8'
      })
    );
    assert.equal(out1.ok, true);
    assert.equal(out1.warnings.length, 0);

    const jsAfter1 = fs.readFileSync(customJsPath, 'utf8');
    const cssAfter1 = fs.readFileSync(customCssPath, 'utf8');
    assert.ok(jsAfter1.includes('console.log("user-custom-js");'));
    assert.ok(cssAfter1.includes('.my-custom-rule { color: red; }'));
    assert.ok(jsAfter1.includes('/* __AG_PLUGIN_PERIODIC_MODEL_PICKER_START__ */'));
    assert.ok(cssAfter1.includes('/* __AG_PLUGIN_PERIODIC_MODEL_PICKER_START__ */'));
    assert.equal(fs.readFileSync(`${customJsPath}.periodic-picker.bak`, 'utf8'), origJs);

    // 2. Idempotent second install
    execFileSync(process.execPath, [INSTALL_MJS_PATH, 'install', '--target-dir', tmpDir, '--json'], {
      encoding: 'utf8'
    });
    const jsAfter2 = fs.readFileSync(customJsPath, 'utf8');
    assert.equal(
      jsAfter2.split('/* __AG_PLUGIN_PERIODIC_MODEL_PICKER_START__ */').length - 1,
      1,
      'Repeat install must not duplicate marker blocks'
    );

    // 3. Status check
    const statusOut = JSON.parse(
      execFileSync(process.execPath, [INSTALL_MJS_PATH, 'status', '--target-dir', tmpDir, '--json'], {
        encoding: 'utf8'
      })
    );
    assert.equal(statusOut.installed, true);
    assert.equal(statusOut.version, '1.6.1');

    // 4. Clean uninstall restores original content verbatim
    const uninstallOut = JSON.parse(
      execFileSync(process.execPath, [INSTALL_MJS_PATH, 'uninstall', '--target-dir', tmpDir, '--json'], {
        encoding: 'utf8'
      })
    );
    assert.equal(uninstallOut.ok, true);
    assert.equal(uninstallOut.removed, true);
    assert.equal(fs.readFileSync(customJsPath, 'utf8'), origJs);
    assert.equal(fs.readFileSync(customCssPath, 'utf8'), origCss);

    const statusAfterUninstall = JSON.parse(
      execFileSync(process.execPath, [INSTALL_MJS_PATH, 'status', '--target-dir', tmpDir, '--json'], {
        encoding: 'utf8'
      })
    );
    assert.equal(statusAfterUninstall.installed, false);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('Regression: Orchestrator secondary-model harvesting via wrapped info SVG, row tooltip, React Fiber JSX/props, and secondary-only text', () => {
  const { doc } = createDomMock();
  const { api } = loadRuntimeWithContext({
    document: doc,
    window: {
      innerWidth: 1280,
      innerHeight: 800,
      addEventListener() {},
      removeEventListener() {}
    }
  });

  // 1. Secondary-only phrasing support in extractOffloadModelsFromText
  assert.deepEqual(
    { ...api.extractOffloadModelsFromText('May offload routine steps to Gemini 4 Hydrogen.') },
    { primaryRaw: '', secondaryRaw: 'Gemini 4 Hydrogen' }
  );
  assert.deepEqual(
    { ...api.extractOffloadModelsFromText('可将常规步骤分流至 Gemini 4 Hydrogen 执行') },
    { primaryRaw: '', secondaryRaw: 'Gemini 4 Hydrogen' }
  );

  // 2. Wrapped ⓘ SVG inside a plain <div> inside <button role="menuitem"> must resolve infoTriggerEl (not null / not rowEl)
  const menu1 = doc.createElement('div');
  menu1.setAttribute('role', 'menu');
  const wrappedOrch = doc.createElement('button');
  wrappedOrch.setAttribute('role', 'menuitem');
  wrappedOrch.textContent = '编排器 Gemini 4 Neon · 超高 新';
  const infoDiv = doc.createElement('div');
  const infoSvg = doc.createElement('svg');
  infoSvg.innerHTML = '<circle cx="12" cy="12" r="10"/><path d="M12 16v-4"/><path d="M12 8h.01"/>';
  infoDiv.appendChild(infoSvg);
  let tip1 = null;
  infoDiv.addEventListener('pointerenter', () => {
    if (!tip1) {
      tip1 = doc.createElement('div');
      tip1.setAttribute('role', 'tooltip');
      tip1.textContent = 'Gemini 4 Neon that may offload routine steps to Gemini 4 Hydrogen. Same Gemini 4 Neon-level quality, fewer tokens used.';
      doc.body.appendChild(tip1);
    }
  });
  infoDiv.addEventListener('mouseleave', () => {
    if (tip1 && tip1.parentNode) tip1.parentNode.removeChild(tip1);
    tip1 = null;
  });
  wrappedOrch.appendChild(infoDiv);
  const helperRow1 = doc.createElement('button');
  helperRow1.setAttribute('role', 'menuitem');
  helperRow1.textContent = 'Gemini 4 Carbon';
  menu1.appendChild(wrappedOrch);
  menu1.appendChild(helperRow1);
  const wrap1 = doc.createElement('div');
  wrap1.appendChild(menu1);
  doc.body.appendChild(wrap1);

  api.enhancePopover(menu1, api.findModelSelectorPopovers(wrap1)[0].rows, { viewMode: 'periodic', scaleMode: 'compact' });
  menu1.querySelector('.ag-pt-dock-chip').dispatchEvent({ type: 'mouseenter' });
  const formula1 = menu1.querySelector('.ag-pt-insp-watermark--formula');
  assert.ok(formula1);
  assert.equal(formula1.getAttribute('data-ag-pt-formula'), 'Ne_X+H', 'Wrapped <div> around info SVG must still trigger hover probe');
  assert.equal(tip1, null);

  // 3. Orchestrator row with NO ⓘ SVG & hasSubmenu=false falls back to hovering rowEl itself
  const menu2 = doc.createElement('div');
  menu2.setAttribute('role', 'menu');
  const rowHoverOrch = doc.createElement('button');
  rowHoverOrch.setAttribute('role', 'menuitem');
  rowHoverOrch.textContent = '编排器 Gemini 4 Carbon · 高';
  let tip2 = null;
  rowHoverOrch.addEventListener('pointerover', () => {
    if (!tip2) {
      tip2 = doc.createElement('div');
      tip2.setAttribute('role', 'tooltip');
      tip2.textContent = 'May offload routine steps to Gemini 4 Hydrogen.';
      doc.body.appendChild(tip2);
    }
  });
  rowHoverOrch.addEventListener('mouseleave', () => {
    if (tip2 && tip2.parentNode) tip2.parentNode.removeChild(tip2);
    tip2 = null;
  });
  const helperRow2 = doc.createElement('button');
  helperRow2.setAttribute('role', 'menuitem');
  helperRow2.textContent = 'Gemini 4 Argon';
  menu2.appendChild(rowHoverOrch);
  menu2.appendChild(helperRow2);
  const wrap2 = doc.createElement('div');
  wrap2.appendChild(menu2);
  doc.body.appendChild(wrap2);

  api.enhancePopover(menu2, api.findModelSelectorPopovers(wrap2)[0].rows, { viewMode: 'periodic', scaleMode: 'compact' });
  menu2.querySelector('.ag-pt-dock-chip').dispatchEvent({ type: 'mouseenter' });
  assert.equal(menu2.querySelector('.ag-pt-insp-watermark--formula').getAttribute('data-ag-pt-formula'), 'C_H+H');
  assert.equal(tip2, null);

  // 4. Synchronous React Fiber JSX-split tooltip harvest (0ms, zero hover events needed)
  const menu3 = doc.createElement('div');
  menu3.setAttribute('role', 'menu');
  const fiberOrch = doc.createElement('button');
  fiberOrch.setAttribute('role', 'menuitem');
  fiberOrch.textContent = '编排器 Gemini 4 Neon · 超高';
  const fiberAnchor = doc.createElement('span');
  fiberAnchor.__reactFiber$test = {
    stateNode: fiberOrch,
    memoizedProps: {},
    return: {
      memoizedProps: {
        children: [
          'Gemini 4 Neon that may offload routine steps to ',
          { $$typeof: Symbol.for('react.element'), props: { children: 'Gemini 4 Carbon' } },
          '.'
        ]
      },
      return: { stateNode: menu3, memoizedProps: { shouldNotLeak: true } }
    }
  };
  fiberOrch.appendChild(fiberAnchor);
  const helperRow3 = doc.createElement('button');
  helperRow3.setAttribute('role', 'menuitem');
  helperRow3.textContent = 'Gemini 4 Silicon';
  menu3.appendChild(fiberOrch);
  menu3.appendChild(helperRow3);
  const wrap3 = doc.createElement('div');
  wrap3.appendChild(menu3);
  doc.body.appendChild(wrap3);

  api.enhancePopover(menu3, api.findModelSelectorPopovers(wrap3)[0].rows, { viewMode: 'periodic', scaleMode: 'compact' });
  menu3.querySelector('.ag-pt-dock-chip').dispatchEvent({ type: 'mouseenter' });
  assert.equal(
    menu3.querySelector('.ag-pt-insp-watermark--formula').getAttribute('data-ag-pt-formula'),
    'Ne_X+C',
    'Synchronous React Fiber JSX-split harvest should immediately show Ne_X+C without hover probing'
  );

  // 5. Synchronous React Props structured offloadModel harvest (0ms)
  const menu4 = doc.createElement('div');
  menu4.setAttribute('role', 'menu');
  const propsOrch = doc.createElement('button');
  propsOrch.setAttribute('role', 'menuitem');
  propsOrch.textContent = 'Orchestrator Claude Opus 5.5 · High';
  propsOrch.__reactProps$test = {
    model: {
      offloadModel: 'MODEL_GEMINI_4_HYDROGEN'
    }
  };
  const helperRow4 = doc.createElement('button');
  helperRow4.setAttribute('role', 'menuitem');
  helperRow4.textContent = 'Gemini 4 Argon';
  menu4.appendChild(propsOrch);
  menu4.appendChild(helperRow4);
  const wrap4 = doc.createElement('div');
  wrap4.appendChild(menu4);
  doc.body.appendChild(wrap4);

  api.enhancePopover(menu4, api.findModelSelectorPopovers(wrap4)[0].rows, { viewMode: 'periodic', scaleMode: 'compact' });
  menu4.querySelector('.ag-pt-dock-chip').dispatchEvent({ type: 'mouseenter' });
  assert.equal(
    menu4.querySelector('.ag-pt-insp-watermark--formula').getAttribute('data-ag-pt-formula'),
    'Opus_H+H',
    'Structured __reactProps$ offloadModel must resolve secondary model synchronously'
  );
});

test('Regression: Orchestrator secondary-model single-letter effort subscript across text, React Fiber, and unlocked fallback', () => {
  const { doc } = createDomMock();
  const { api } = loadRuntimeWithContext({
    document: doc,
    window: {
      innerWidth: 1280,
      innerHeight: 800,
      addEventListener() {},
      removeEventListener() {}
    }
  });

  // 1. formatEffortSubscript & extractEffortFromFragment across enums, full-width parens, separators, and suffixes
  assert.equal(api.formatEffortSubscript('THINKING_LEVEL_LOW'), 'L');
  assert.equal(api.formatEffortSubscript('REASONING_EFFORT_EXTRA_HIGH'), 'X');
  assert.equal(api.formatEffortSubscript('EFFORT_MEDIUM'), 'M');
  assert.equal(api.formatEffortSubscript('Minimal thinking'), 'm');
  assert.equal(api.formatEffortSubscript('中等'), 'M');
  assert.equal(api.extractEffortFromFragment('Gemini 4 Carbon（中等）'), '中等');
  assert.equal(api.extractEffortFromFragment('Gemini 4 Hydrogen - Low thinking.'), 'Low');
  assert.equal(api.extractEffortFromFragment('Gemini 4 Hydrogen · 超高'), '超高');
  assert.equal(api.extractEffortFromFragment('MODEL_GEMINI_4_HYDROGEN_THINKING_LEVEL_LOW'), 'LOW');
  assert.equal(api.extractEffortFromFragment('Gemini 4 Hydrogen'), '');

  // 2. React Fiber with BOTH plain offload tooltip text AND sibling offloadEffort (must NOT short-circuit before finding offloadEffort)
  const menuA = doc.createElement('div');
  menuA.setAttribute('role', 'menu');
  const orchA = doc.createElement('button');
  orchA.setAttribute('role', 'menuitem');
  orchA.textContent = '编排器 Gemini 4 Neon · 超高';
  const anchorA = doc.createElement('span');
  anchorA.__reactFiber$test = {
    stateNode: orchA,
    memoizedProps: {
      tooltipText: 'Gemini 4 Neon that may offload routine steps to Gemini 4 Hydrogen.'
    },
    sibling: {
      memoizedProps: {
        offloadEffort: 'THINKING_LEVEL_LOW'
      }
    }
  };
  orchA.appendChild(anchorA);
  const helperA = doc.createElement('button');
  helperA.setAttribute('role', 'menuitem');
  helperA.textContent = 'Gemini 4 Argon';
  menuA.appendChild(orchA);
  menuA.appendChild(helperA);
  const wrapA = doc.createElement('div');
  wrapA.appendChild(menuA);
  doc.body.appendChild(wrapA);

  api.enhancePopover(menuA, api.findModelSelectorPopovers(wrapA)[0].rows, { viewMode: 'periodic', scaleMode: 'compact' });
  menuA.querySelector('.ag-pt-dock-chip').dispatchEvent({ type: 'mouseenter' });
  assert.equal(
    menuA.querySelector('.ag-pt-insp-watermark--formula').getAttribute('data-ag-pt-formula'),
    'Ne_X+H_L',
    'Non-short-circuiting React Fiber scan must capture sibling offloadEffort when tooltip string omits effort'
  );

  // 3. React Fiber nested executionModel.modelOrAlias + reasoningEffort
  const menuB = doc.createElement('div');
  menuB.setAttribute('role', 'menu');
  const orchB = doc.createElement('button');
  orchB.setAttribute('role', 'menuitem');
  orchB.textContent = '编排器 Gemini 4 Neon · 高';
  orchB.__reactProps$test = {
    model: { model: 'MODEL_GEMINI_4_NEON', thinkingLevel: 'THINKING_LEVEL_HIGH' },
    executionModel: {
      modelOrAlias: { model: 'MODEL_GEMINI_4_CARBON' },
      reasoningEffort: 'REASONING_EFFORT_HIGH'
    }
  };
  const helperB = doc.createElement('button');
  helperB.setAttribute('role', 'menuitem');
  helperB.textContent = 'Gemini 4 Argon';
  menuB.appendChild(orchB);
  menuB.appendChild(helperB);
  const wrapB = doc.createElement('div');
  wrapB.appendChild(menuB);
  doc.body.appendChild(wrapB);

  api.enhancePopover(menuB, api.findModelSelectorPopovers(wrapB)[0].rows, { viewMode: 'periodic', scaleMode: 'compact' });
  menuB.querySelector('.ag-pt-dock-chip').dispatchEvent({ type: 'mouseenter' });
  assert.equal(
    menuB.querySelector('.ag-pt-insp-watermark--formula').getAttribute('data-ag-pt-formula'),
    'Ne_H+C_H',
    'Nested executionModel.modelOrAlias and reasoningEffort must render C_H subscript'
  );

  // 4. Unlocked-model fallback: plain tooltip text inherits secondary model current effort from popover list
  const menuC = doc.createElement('div');
  menuC.setAttribute('role', 'menu');
  const orchC = doc.createElement('button');
  orchC.setAttribute('role', 'menuitem');
  orchC.textContent = 'Orchestrator Gemini 4 Neon · Extra High';
  orchC.setAttribute('title', 'Gemini 4 Neon that may offload routine steps to Gemini 4 Hydrogen.');
  const hydrogenRowC = doc.createElement('button');
  hydrogenRowC.setAttribute('role', 'menuitem');
  hydrogenRowC.textContent = 'Gemini 4 Hydrogen 中 新';
  menuC.appendChild(orchC);
  menuC.appendChild(hydrogenRowC);
  const wrapC = doc.createElement('div');
  wrapC.appendChild(menuC);
  doc.body.appendChild(wrapC);

  api.enhancePopover(menuC, api.findModelSelectorPopovers(wrapC)[0].rows, { viewMode: 'periodic', scaleMode: 'compact' });
  menuC.querySelector('.ag-pt-dock-chip').dispatchEvent({ type: 'mouseenter' });
  assert.equal(
    menuC.querySelector('.ag-pt-insp-watermark--formula').getAttribute('data-ag-pt-formula'),
    'Ne_X+H_M',
    'When tooltip and Fiber omit secondary effort, must inherit effort from matching unlocked model row'
  );
});

test('Regression: right-clicking Orchestrator harvests its model submenu without spawning a second Periodic Table and supports nested effort drill-down', () => {
  const { doc } = createDomMock();
  const observerInstances = [];
  class MockMutationObserver {
    constructor(cb) {
      this.cb = cb;
      this.target = null;
      observerInstances.push(this);
    }
    observe(target) {
      this.target = target;
    }
    disconnect() {
      this.target = null;
    }
    takeRecords() {
      return [];
    }
  }

  const { api } = loadRuntimeWithContext({
    document: doc,
    MutationObserver: MockMutationObserver,
    requestAnimationFrame: (cb) => cb(),
    cancelAnimationFrame: () => {},
    window: {
      innerWidth: 1280,
      innerHeight: 800,
      addEventListener() {},
      removeEventListener() {}
    }
  });

  function notifyDocAdded(node) {
    for (const obs of observerInstances) {
      if (obs.target && (obs.target === doc.body || obs.target === doc.documentElement)) {
        obs.cb([{ type: 'childList', target: doc.body, addedNodes: [node], removedNodes: [] }]);
      }
    }
  }

  // Main model selector popover (3/118 unlocked)
  const mainMenu = doc.createElement('div');
  mainMenu.setAttribute('role', 'menu');
  mainMenu._rect = { left: 200, top: 200, width: 690, height: 420, right: 890, bottom: 620 };

  const makeMainRow = (label, checked = false) => {
    const btn = doc.createElement('button');
    btn.setAttribute('role', 'menuitem');
    if (checked) btn.setAttribute('aria-checked', 'true');
    btn.textContent = label;
    mainMenu.appendChild(btn);
    return btn;
  };

  makeMainRow('Gemini 4 Hydrogen 中 新', false);
  makeMainRow('Gemini 4 Carbon 中 新', false);
  makeMainRow('Gemini 4 Neon · 超高 新', false);
  const orchRow = makeMainRow('编排器 Gemini 4 Neon · 超高 新', true);
  orchRow.setAttribute('aria-haspopup', 'menu');
  doc.body.appendChild(mainMenu);

  const cleanup = api.startRuntime();
  assert.equal(mainMenu.getAttribute('data-ag-pt-host'), '1');
  assert.equal(doc.querySelectorAll('.ag-pt-root').length, 1);

  // Hovering Orchestrator row mounts native Level 2 Orchestrator model submenu (NOT an effort-only submenu!)
  let orchSubPopper = null;
  let orchSubMenu = null;
  let l3Popper = null;
  let l3Menu = null;
  const l3Clicked = [];

  const subNeClicked = [];
  orchRow.addEventListener('pointerenter', () => {
    if (orchSubPopper && orchSubPopper.isConnected) return;
    orchSubPopper = doc.createElement('div');
    orchSubPopper.setAttribute('data-radix-popper-content-wrapper', '');
    orchSubMenu = doc.createElement('div');
    orchSubMenu.setAttribute('role', 'menu');
    orchSubMenu.setAttribute('data-slot', 'dropdown-menu-sub-content');

    const subC = doc.createElement('button');
    subC.setAttribute('role', 'menuitem');
    subC.setAttribute('aria-haspopup', 'menu');
    subC.textContent = 'Gemini 4 Carbon 中 ›';
    subC.addEventListener('pointerenter', () => {
      if (l3Popper && l3Popper.isConnected) return;
      l3Popper = doc.createElement('div');
      l3Popper.setAttribute('data-radix-popper-content-wrapper', '');
      l3Menu = doc.createElement('div');
      l3Menu.setAttribute('role', 'menu');
      l3Menu.setAttribute('data-slot', 'dropdown-menu-sub-content');
      ['低', '中', '高', '超高'].forEach((lvl) => {
        const eb = doc.createElement('button');
        eb.setAttribute('role', 'menuitemradio');
        if (lvl === '中') eb.setAttribute('aria-checked', 'true');
        eb.textContent = lvl;
        eb.addEventListener('click', () => l3Clicked.push(`C:${lvl}`));
        l3Menu.appendChild(eb);
      });
      l3Popper.appendChild(l3Menu);
      doc.body.appendChild(l3Popper);
      notifyDocAdded(l3Popper);
    });

    const subNe = doc.createElement('button');
    subNe.setAttribute('role', 'menuitem');
    subNe.setAttribute('aria-checked', 'true');
    subNe.setAttribute('aria-haspopup', 'menu');
    subNe.textContent = 'Gemini 4 Neon 超高 ›';
    subNe.addEventListener('pointerenter', () => {
      if (l3Popper && l3Popper.isConnected) return;
      l3Popper = doc.createElement('div');
      l3Popper.setAttribute('data-radix-popper-content-wrapper', '');
      l3Menu = doc.createElement('div');
      l3Menu.setAttribute('role', 'menu');
      l3Menu.setAttribute('data-slot', 'dropdown-menu-sub-content');
      ['低', '中', '高', '超高'].forEach((lvl) => {
        const eb = doc.createElement('button');
        eb.setAttribute('role', 'menuitemradio');
        if (lvl === '超高') eb.setAttribute('aria-checked', 'true');
        eb.textContent = lvl;
        eb.addEventListener('click', () => subNeClicked.push(`Ne:${lvl}`));
        l3Menu.appendChild(eb);
      });
      l3Popper.appendChild(l3Menu);
      doc.body.appendChild(l3Popper);
      notifyDocAdded(l3Popper);
    });

    const subOpus = doc.createElement('button');
    subOpus.setAttribute('role', 'menuitem');
    subOpus.setAttribute('aria-haspopup', 'menu');
    subOpus.textContent = 'Claude Opus 5.5 中 ›';

    orchSubMenu.appendChild(subC);
    orchSubMenu.appendChild(subNe);
    orchSubMenu.appendChild(subOpus);
    orchSubPopper.appendChild(orchSubMenu);
    doc.body.appendChild(orchSubPopper);
    // Simulate MutationObserver seeing the newly mounted Orchestrator submenu
    notifyDocAdded(orchSubPopper);
  });

  const orchChip = mainMenu.querySelector('.ag-pt-dock-chip.is-orchestrator');
  assert.ok(orchChip, 'Main popover should render Orchestrator dock chip');

  orchChip.dispatchEvent({
    type: 'contextmenu',
    clientX: 300,
    clientY: 500,
    preventDefault() {},
    stopPropagation() {},
    stopImmediatePropagation() {}
  });

  // 1. Submenu must NOT be hijacked into a second Periodic Table
  assert.ok(orchSubMenu, 'Native Orchestrator submenu should have been mounted');
  assert.equal(orchSubMenu.hasAttribute('data-ag-pt-host'), false, 'Orchestrator submenu must NOT become a second Periodic Table host');
  assert.equal(doc.querySelectorAll('[data-ag-pt-host="1"]').length, 1, 'Only main popover should carry data-ag-pt-host');
  assert.equal(doc.querySelectorAll('.ag-pt-root').length, 1, 'Only one .ag-pt-root must exist');
  assert.equal(orchSubMenu.getAttribute('data-ag-pt-native-sub'), '1', 'Native Orchestrator submenu must be hidden cleanly');

  // 2. Custom context menu harvests the Orchestrator models cleanly as unified full-row buttons (including Claude brand SVG icon)
  const ctxMenu = doc.querySelector('.ag-pt-effort-menu');
  assert.ok(ctxMenu, 'Custom context menu should appear on right-click');
  assert.equal(ctxMenu.getAttribute('data-ag-pt-menu-kind'), 'models');
  assert.equal(ctxMenu.querySelector('.ag-pt-effort-sub').textContent, '编排模型');
  const modelButtons = ctxMenu.querySelectorAll('[data-ag-pt-orch-model]');
  assert.deepEqual(
    modelButtons.map((b) => b.getAttribute('data-ag-pt-orch-model')),
    ['Gemini 4 Carbon', 'Gemini 4 Neon', 'Claude Opus 5.5']
  );
  assert.ok(modelButtons[2].querySelector('svg.ag-pt-brand-svg'), 'Non-element Claude row in Orchestrator menu should render brand icon');
  assert.equal(ctxMenu.querySelectorAll('.ag-pt-effort-drill-btn').length, 0, 'Unified row button replaces split drill button');

  // Root pointer shield stops pointermove inside rootEl from bubbling to mainMenu while menu is open
  let leakedMove = 0;
  mainMenu.addEventListener('pointermove', () => {
    leakedMove++;
  });
  const anyCell = mainMenu.querySelector('.ag-pt-cell');
  anyCell.dispatchEvent({ type: 'pointermove', bubbles: true });
  assert.equal(leakedMove, 0, 'Root pointer shield must keep Radix Level 2/3 alive across grid moves');

  // 3. Clicking unified Gemini 4 Carbon row directly drills into 3rd-level effort options and forwards click
  const drillC = ctxMenu.querySelector('[data-ag-pt-orch-model="Gemini 4 Carbon"]');
  assert.equal(drillC.getAttribute('data-ag-pt-drill-model'), 'Gemini 4 Carbon');
  drillC.click();

  assert.equal(ctxMenu.getAttribute('data-ag-pt-menu-kind'), 'effort');
  assert.ok(ctxMenu.querySelector('.ag-pt-effort-back'), '3rd-level effort view must include Back button');
  const l3Labels = ctxMenu.querySelectorAll('.ag-pt-effort-item[data-ag-pt-effort-label]').map((b) =>
    b.getAttribute('data-ag-pt-effort-label')
  );
  assert.deepEqual(l3Labels, ['低', '中', '高', '超高']);
  ctxMenu.querySelector('[data-ag-pt-effort-label="高"]').click();
  assert.deepEqual(l3Clicked, ['C:高'], 'Picking 3rd-level effort must click native High option');
  assert.equal(doc.querySelector('.ag-pt-effort-menu'), null, 'Picking 3rd-level effort should dismiss context menu');

  // Shield must be removed after closing so normal pointermove bubbles again
  anyCell.dispatchEvent({ type: 'pointermove', bubbles: true });
  assert.equal(leakedMove, 1, 'Root pointer shield must detach cleanly after closing effort menu');

  // 4. Detached Level 2 & detached Level 3 auto-reconnect cleanly on Orchestrator drill-down & click
  if (l3Popper && l3Popper.parentNode) l3Popper.parentNode.removeChild(l3Popper);
  if (orchSubPopper && orchSubPopper.parentNode) orchSubPopper.parentNode.removeChild(orchSubPopper);
  l3Popper = null;
  orchSubPopper = null;

  orchChip.dispatchEvent({
    type: 'contextmenu',
    clientX: 300,
    clientY: 500,
    preventDefault() {},
    stopPropagation() {},
    stopImmediatePropagation() {}
  });
  const ctxMenu2 = doc.querySelector('.ag-pt-effort-menu');
  assert.ok(ctxMenu2);
  // Simulate Radix closing & removing Level 2 while user moves cursor to click [▸]
  if (orchSubPopper && orchSubPopper.parentNode) orchSubPopper.parentNode.removeChild(orchSubPopper);
  orchSubPopper = null;

  ctxMenu2.querySelector('[data-ag-pt-drill-model="Gemini 4 Neon"]').click();
  assert.equal(ctxMenu2.getAttribute('data-ag-pt-menu-kind'), 'effort', 'Detached Level 2 must auto-reopen before opening Level 3 effort');
  assert.deepEqual(
    ctxMenu2.querySelectorAll('.ag-pt-effort-item[data-ag-pt-effort-label]').map((b) => b.getAttribute('data-ag-pt-effort-label')),
    ['低', '中', '高', '超高']
  );

  // Simulate Radix closing BOTH Level 3 and Level 2 while user decides on an effort option
  if (l3Popper && l3Popper.parentNode) l3Popper.parentNode.removeChild(l3Popper);
  if (orchSubPopper && orchSubPopper.parentNode) orchSubPopper.parentNode.removeChild(orchSubPopper);
  l3Popper = null;
  orchSubPopper = null;

  ctxMenu2.querySelector('[data-ag-pt-effort-label="高"]').click();
  assert.deepEqual(subNeClicked, ['Ne:高'], 'Detached Level 3 + Level 2 must auto-reopen and click Neon High option');
  assert.equal(doc.querySelector('.ag-pt-effort-menu'), null);

  // 5. Even in List mode, an open non-sub-content 2-model [role="menu"] while main [data-ag-pt-host="1"] is connected is never hijacked
  mainMenu.querySelector('[data-ag-pt-action="view-list"]').click();
  assert.equal(mainMenu.getAttribute('data-ag-pt-mode'), 'list');
  const floatingSub = doc.createElement('div');
  floatingSub.setAttribute('role', 'menu');
  const f1 = doc.createElement('button');
  f1.setAttribute('role', 'menuitem');
  f1.textContent = 'Gemini 4 Carbon';
  const f2 = doc.createElement('button');
  f2.setAttribute('role', 'menuitem');
  f2.textContent = 'Gemini 4 Neon';
  floatingSub.appendChild(f1);
  floatingSub.appendChild(f2);
  doc.body.appendChild(floatingSub);
  notifyDocAdded(floatingSub);
  assert.equal(floatingSub.hasAttribute('data-ag-pt-host'), false, 'Secondary menu must never be enhanced while main host is open');

  cleanup();
});

test('Regression (v1.5.2): Chuanban async EN->ZH i18n race + Radix pointerdown unmount/closing never reverts to default Medium', () => {
  const { doc } = createDomMock();
  const observerInstances = [];
  class MockMutationObserver {
    constructor(cb) {
      this.cb = cb;
      this.target = null;
      observerInstances.push(this);
    }
    observe(target) {
      this.target = target;
    }
    disconnect() {
      this.target = null;
    }
    takeRecords() {
      return [];
    }
  }

  doc.documentElement.setAttribute('data-ag-lang', 'zh-CN');
  const { api } = loadRuntimeWithContext({
    document: doc,
    MutationObserver: MockMutationObserver,
    requestAnimationFrame: (cb) => cb(),
    cancelAnimationFrame: () => {},
    window: {
      innerWidth: 1280,
      innerHeight: 800,
      addEventListener() {},
      removeEventListener() {}
    }
  });

  // Pure helper assertions for EN <-> ZH canonical effort matching & display formatting
  assert.equal(api.normalizeEffortKey('Low'), 'low');
  assert.equal(api.normalizeEffortKey('低 ✓'), 'low');
  assert.equal(api.normalizeEffortKey('Extra High'), 'extra-high');
  assert.equal(api.normalizeEffortKey('超高'), 'extra-high');
  assert.equal(api.normalizeEffortKey('中等'), 'medium');
  assert.equal(api.normalizeEffortKey('最低'), 'minimal');
  assert.equal(api.formatEffortMenuLabel('Low', 'zh'), '低');
  assert.equal(api.formatEffortMenuLabel('Medium', 'zh'), '中');
  assert.equal(api.formatEffortMenuLabel('High', 'zh'), '高');
  assert.equal(api.formatEffortMenuLabel('Extra High', 'zh'), '超高');
  assert.equal(api.formatEffortMenuLabel('Low (Default)', 'zh'), '低 (Default)');
  assert.equal(api.formatEffortMenuLabel('超高', 'en'), 'Extra High');
  assert.equal(api.formatEffortMenuLabel('低', 'en'), 'Low');

  function notifyObs() {
    for (const obs of observerInstances) {
      if (obs.target) {
        obs.cb([{ type: 'childList', target: doc.body, addedNodes: [], removedNodes: [] }]);
      }
    }
  }

  const menu = doc.createElement('div');
  menu.setAttribute('role', 'menu');
  menu._rect = { left: 200, top: 200, width: 690, height: 420, right: 890, bottom: 620 };

  let directMainRowClicks = 0;
  const makeRow = (text, active = false) => {
    const b = doc.createElement('button');
    b.setAttribute('role', 'menuitem');
    if (active) b.setAttribute('aria-checked', 'true');
    b.textContent = text;
    b.addEventListener('click', () => {
      directMainRowClicks++;
    });
    menu.appendChild(b);
    return b;
  };

  makeRow('Gemini 4 Hydrogen 中 新');
  makeRow('Gemini 4 Carbon 中 新');
  const neonRow = makeRow('Gemini 4 Neon · 中 新', true);
  neonRow.setAttribute('aria-haspopup', 'menu');
  const orchRow = makeRow('编排器 Gemini 4 Neon · 超高 新', false);
  orchRow.setAttribute('aria-haspopup', 'menu');
  doc.body.appendChild(menu);

  // First mount: raw English labels BEFORE Chuanban translates them to Chinese!
  // After reopen: simulate Chuanban having already translated them to Chinese!
  let neonMountCount = 0;
  let neonSubPopper = null;
  let neonSubMenu = null;
  const pickedNeonEfforts = [];

  neonRow.addEventListener('pointerenter', () => {
    if (neonSubPopper && neonSubPopper.isConnected && neonSubMenu.getAttribute('data-state') !== 'closed') return;
    if (neonSubPopper && neonSubPopper.parentNode) neonSubPopper.parentNode.removeChild(neonSubPopper);
    neonMountCount++;
    const mountLabels = neonMountCount === 1 ? ['Low', 'Medium', 'High', 'Extra High'] : ['低', '中', '高', '超高'];

    neonSubPopper = doc.createElement('div');
    neonSubPopper.setAttribute('data-radix-popper-content-wrapper', '');
    neonSubMenu = doc.createElement('div');
    neonSubMenu.setAttribute('role', 'menu');
    neonSubMenu.setAttribute('data-slot', 'dropdown-menu-sub-content');
    neonSubMenu.setAttribute('data-state', 'open');

    mountLabels.forEach((lbl) => {
      const opt = doc.createElement('button');
      opt.setAttribute('role', 'menuitemradio');
      if (lbl === 'Medium' || lbl === '中') opt.setAttribute('aria-checked', 'true');
      opt.textContent = lbl;
      opt.addEventListener('click', () => {
        pickedNeonEfforts.push(`${neonMountCount}:${lbl}`);
        if (neonSubPopper && neonSubPopper.parentNode) neonSubPopper.parentNode.removeChild(neonSubPopper);
      });
      neonSubMenu.appendChild(opt);
    });
    neonSubPopper.appendChild(neonSubMenu);
    doc.body.appendChild(neonSubPopper);
    notifyObs();
  });

  // Orchestrator Level-2 & Level-3 EN->ZH i18n race setup
  let orchPopper = null;
  let orchMenu = null;
  let l3Popper = null;
  let l3Menu = null;
  let l3MountCount = 0;
  const pickedOrchEfforts = [];

  orchRow.addEventListener('pointerenter', () => {
    if (orchPopper && orchPopper.isConnected) return;
    orchPopper = doc.createElement('div');
    orchPopper.setAttribute('data-radix-popper-content-wrapper', '');
    orchMenu = doc.createElement('div');
    orchMenu.setAttribute('role', 'menu');
    orchMenu.setAttribute('data-slot', 'dropdown-menu-sub-content');
    orchMenu.setAttribute('data-state', 'open');

    const subNeon = doc.createElement('button');
    subNeon.setAttribute('role', 'menuitem');
    subNeon.setAttribute('aria-haspopup', 'menu');
    subNeon.textContent = 'Gemini 4 Neon Extra High ›';
    subNeon.addEventListener('pointerenter', () => {
      if (l3Popper && l3Popper.isConnected && l3Menu.getAttribute('data-state') !== 'closed') return;
      if (l3Popper && l3Popper.parentNode) l3Popper.parentNode.removeChild(l3Popper);
      l3MountCount++;
      const l3Labels = l3MountCount === 1 ? ['Low', 'Medium', 'High', 'Extra High'] : ['低', '中', '高', '超高'];
      l3Popper = doc.createElement('div');
      l3Popper.setAttribute('data-radix-popper-content-wrapper', '');
      l3Menu = doc.createElement('div');
      l3Menu.setAttribute('role', 'menu');
      l3Menu.setAttribute('data-slot', 'dropdown-menu-sub-content');
      l3Menu.setAttribute('data-state', 'open');
      l3Labels.forEach((lbl) => {
        const eb = doc.createElement('button');
        eb.setAttribute('role', 'menuitemradio');
        if (lbl === 'Extra High' || lbl === '超高') eb.setAttribute('aria-checked', 'true');
        eb.textContent = lbl;
        eb.addEventListener('click', () => {
          pickedOrchEfforts.push(`${l3MountCount}:${lbl}`);
          if (l3Popper && l3Popper.parentNode) l3Popper.parentNode.removeChild(l3Popper);
          if (orchPopper && orchPopper.parentNode) orchPopper.parentNode.removeChild(orchPopper);
        });
        l3Menu.appendChild(eb);
      });
      l3Popper.appendChild(l3Menu);
      doc.body.appendChild(l3Popper);
      notifyObs();
    });

    const subCarbon = doc.createElement('button');
    subCarbon.setAttribute('role', 'menuitem');
    subCarbon.setAttribute('aria-haspopup', 'menu');
    subCarbon.textContent = 'Gemini 4 Carbon Medium ›';
    orchMenu.appendChild(subNeon);
    orchMenu.appendChild(subCarbon);
    orchPopper.appendChild(orchMenu);
    doc.body.appendChild(orchPopper);
    notifyObs();
  });

  const cleanup = api.startRuntime();
  const neTile = menu.querySelector('[data-ag-pt-z="10"]');
  assert.ok(neTile);

  // 1. Right-click Ne while UI is Chinese & native submenu initially mounted in English
  neTile.dispatchEvent({
    type: 'contextmenu',
    clientX: 460,
    clientY: 220,
    preventDefault() {},
    stopPropagation() {},
    stopImmediatePropagation() {}
  });

  const effortMenu = doc.querySelector('.ag-pt-effort-menu');
  assert.ok(effortMenu);
  const renderedLabels = effortMenu.querySelectorAll('.ag-pt-effort-item-label').map((el) => el.textContent);
  const renderedKeys = effortMenu.querySelectorAll('.ag-pt-effort-item').map((el) => el.getAttribute('data-ag-pt-effort-key'));
  assert.deepEqual(renderedLabels, ['低', '中', '高', '超高'], 'Chinese UI must display localized Chinese labels even when harvested pre-i18n');
  assert.deepEqual(renderedKeys, ['low', 'medium', 'high', 'extra-high']);

  // Simulate Chuanban translating existing native DOM + Radix unmounting native submenu on pointerdown
  if (neonSubPopper && neonSubPopper.parentNode) neonSubPopper.parentNode.removeChild(neonSubPopper);
  neonSubPopper = null;

  effortMenu.querySelector('[data-ag-pt-effort-key="low"]').click();
  assert.deepEqual(pickedNeonEfforts, ['2:低'], 'Clicking 低 (from pre-i18n Low) must reopen and match 中文 低 instead of falling back to Medium');
  assert.equal(directMainRowClicks, 0, 'Must NEVER click main model row (default Medium)');
  assert.equal(doc.querySelector('.ag-pt-effort-menu'), null);

  // 2. Test data-state="closed" Radix exit-animation branch (still isConnected === true, but closed)
  neTile.dispatchEvent({
    type: 'contextmenu',
    clientX: 460,
    clientY: 220,
    preventDefault() {},
    stopPropagation() {},
    stopImmediatePropagation() {}
  });
  const effortMenuClosed = doc.querySelector('.ag-pt-effort-menu');
  assert.ok(effortMenuClosed);
  // Keep neonSubMenu connected in DOM, just mark data-state="closed"
  neonSubMenu.setAttribute('data-state', 'closed');
  effortMenuClosed.querySelector('[data-ag-pt-effort-key="extra-high"]').click();
  assert.deepEqual(pickedNeonEfforts, ['2:低', '4:超高'], 'Must treat data-state="closed" item as unmounted and cleanly reopen to click 超高');
  assert.equal(directMainRowClicks, 0);

  // 3. Test Orchestrator Level 2 + Level 3 EN->ZH i18n race & detached reopen
  const orchChip = menu.querySelector('.ag-pt-dock-chip.is-orchestrator');
  orchChip.dispatchEvent({
    type: 'contextmenu',
    clientX: 300,
    clientY: 500,
    preventDefault() {},
    stopPropagation() {},
    stopImmediatePropagation() {}
  });
  const orchCtx = doc.querySelector('.ag-pt-effort-menu');
  assert.ok(orchCtx);
  const orchPills = orchCtx.querySelectorAll('.ag-pt-badge--effort').map((el) => el.textContent);
  assert.deepEqual(orchPills, ['超高', '中'], 'Orchestrator Level-2 effort pills must be normalized to Chinese in zh UI');

  orchCtx.querySelector('[data-ag-pt-drill-model="Gemini 4 Neon"]').click();
  const l3Rendered = orchCtx.querySelectorAll('.ag-pt-effort-item-label').map((el) => el.textContent);
  assert.deepEqual(l3Rendered, ['低', '中', '高', '超高'], 'Orchestrator Level-3 must render Chinese labels even when harvested pre-i18n');

  // Detach both L3 and L2 before picking 低 -> reopened L3 mounts in Chinese
  if (l3Popper && l3Popper.parentNode) l3Popper.parentNode.removeChild(l3Popper);
  if (orchPopper && orchPopper.parentNode) orchPopper.parentNode.removeChild(orchPopper);
  l3Popper = null;
  orchPopper = null;
  orchCtx.querySelector('[data-ag-pt-effort-key="low"]').click();
  assert.deepEqual(pickedOrchEfforts, ['2:低'], 'Orchestrator L3 reopen must match 中文 低 from pre-i18n Low');
  assert.equal(directMainRowClicks, 0);

  // 4. Fresh English UI host must format effort labels cleanly in English
  cleanup();
  doc.body.removeChild(menu);
  doc.documentElement.setAttribute('data-ag-lang', 'en');
  const enHost = doc.createElement('div');
  enHost.setAttribute('role', 'menu');
  enHost._rect = { left: 200, top: 200, width: 690, height: 420, right: 890, bottom: 620 };
  const enH = doc.createElement('button');
  enH.setAttribute('role', 'menuitem');
  enH.textContent = 'Gemini 4 Hydrogen Medium NEW';
  const enNe = doc.createElement('button');
  enNe.setAttribute('role', 'menuitem');
  enNe.setAttribute('aria-haspopup', 'menu');
  enNe.setAttribute('aria-checked', 'true');
  enNe.textContent = 'Gemini 4 Neon · Medium NEW';
  enHost.appendChild(enH);
  enHost.appendChild(enNe);
  doc.body.appendChild(enHost);
  let enSubPopper = null;
  enNe.addEventListener('pointerenter', () => {
    if (enSubPopper && enSubPopper.isConnected) return;
    enSubPopper = doc.createElement('div');
    enSubPopper.setAttribute('data-radix-popper-content-wrapper', '');
    const subM = doc.createElement('div');
    subM.setAttribute('role', 'menu');
    subM.setAttribute('data-slot', 'dropdown-menu-sub-content');
    ['低', '中', '高', '超高'].forEach((lbl) => {
      const opt = doc.createElement('button');
      opt.setAttribute('role', 'menuitemradio');
      opt.textContent = lbl;
      subM.appendChild(opt);
    });
    enSubPopper.appendChild(subM);
    doc.body.appendChild(enSubPopper);
  });
  const enCleanup = api.startRuntime();
  enHost.querySelector('[data-ag-pt-z="10"]').dispatchEvent({
    type: 'contextmenu',
    clientX: 460,
    clientY: 220,
    preventDefault() {},
    stopPropagation() {},
    stopImmediatePropagation() {}
  });
  const enMenu = doc.querySelector('.ag-pt-effort-menu');
  assert.ok(enMenu);
  const enLabels = enMenu.querySelectorAll('.ag-pt-effort-item-label').map((el) => el.textContent);
  assert.deepEqual(enLabels, ['Low', 'Medium', 'High', 'Extra High'], 'English UI must format Chinese effort labels cleanly to English');

  enCleanup();
});

test('Scientific Aesthetics (v1.6.0): atomic emission spectra, 118-element Physics Archive flip, Orchestrator molecular bond, 3 skins, and quantum jump', () => {
  const { doc } = createDomMock();
  const storageMap = new Map();
  const winListeners = new Map();
  const mockWin = {
    innerWidth: 1280,
    innerHeight: 800,
    addEventListener(type, fn) {
      if (!winListeners.has(type)) winListeners.set(type, new Set());
      winListeners.get(type).add(fn);
    },
    removeEventListener(type, fn) {
      if (winListeners.has(type)) winListeners.get(type).delete(fn);
    },
    dispatchEvent(ev) {
      const set = winListeners.get(ev.type);
      if (set) {
        for (const fn of Array.from(set)) fn(ev);
      }
    }
  };

  doc.documentElement.setAttribute('data-ag-lang', 'zh-CN');
  const { api } = loadRuntimeWithContext({
    document: doc,
    innerWidth: 1280,
    innerHeight: 800,
    addEventListener: mockWin.addEventListener,
    removeEventListener: mockWin.removeEventListener,
    localStorage: {
      getItem: (k) => (storageMap.has(k) ? storageMap.get(k) : null),
      setItem: (k, v) => storageMap.set(k, String(v))
    },
    requestAnimationFrame: (cb) => cb(),
    cancelAnimationFrame: () => {}
  });

  // 1. Validate physics metadata & electron configurations across ALL 118 elements
  for (let z = 1; z <= 118; z++) {
    const cfg = api.getElectronConfig(z);
    assert.ok(cfg && cfg.length >= 3, `Z=${z} must produce a valid electron configuration, got "${cfg}"`);
    const lines = api.getElementEmissionLines(z);
    assert.ok(Array.isArray(lines) && lines.length >= 2, `Z=${z} must have >=2 visible emission lines`);
    for (const nm of lines) {
      assert.ok(nm >= 380 && nm <= 740, `Z=${z} wavelength ${nm}nm must be within visible range`);
      assert.match(api.wavelengthToRgb(nm), /^rgb\(\d+, \d+, \d+\)$/);
    }
    const metaZh = api.getElementArchiveMeta(z, 'zh');
    const metaEn = api.getElementArchiveMeta(z, 'en');
    const ruName = api.getElementRuName(z);
    assert.ok(ruName && /[\u0400-\u04FF]/.test(ruName), `Z=${z} must have Cyrillic Russian name, got "${ruName}"`);
    assert.ok(metaZh && metaZh.config === cfg && metaZh.ru === ruName && metaZh.phase && metaZh.year && metaZh.note);
    assert.ok(metaEn && metaEn.config === cfg && metaEn.ru === ruName && metaEn.phase && metaEn.year && metaEn.note);
  }

  // Spot-check exact textbook electron configurations (including Aufbau exceptions), spectra, and 1869 Russian names
  assert.equal(api.getElementRuName(1), 'Водородъ');
  assert.equal(api.getElementRuName(6), 'Углеродъ');
  assert.equal(api.getElementRuName(10), 'Неонъ');
  assert.equal(api.getElementRuName(79), 'Золото');
  assert.equal(api.getElectronConfig(1), '1s¹');
  assert.equal(api.getElectronConfig(6), '1s² 2s² 2p²');
  assert.equal(api.getElectronConfig(10), '1s² 2s² 2p⁶');
  assert.equal(api.getElectronConfig(18), '[Ne] 3s² 3p⁶');
  assert.equal(api.getElectronConfig(24), '[Ar] 3d⁵ 4s¹');
  assert.equal(api.getElectronConfig(29), '[Ar] 3d¹⁰ 4s¹');
  assert.equal(api.getElectronConfig(79), '[Xe] 4f¹⁴ 5d¹⁰ 6s¹');
  assert.equal(api.getElectronConfig(118), '[Rn] 5f¹⁴ 6d¹⁰ 7s² 7p⁶');
  assert.deepEqual(Array.from(api.getElementEmissionLines(1)), [410, 434, 486, 656]);
  assert.deepEqual(Array.from(api.getElementEmissionLines(10)), [540, 585, 603, 614, 627, 640, 651, 693]);
  assert.equal(api.getElementArchiveMeta(10, 'zh').year, '1898');
  assert.equal(api.getElementArchiveMeta(10, 'zh').phase, '气态');
  assert.equal(api.getElementArchiveMeta(6, 'zh').electronegativity, '2.55');
  assert.equal(api.getElementArchiveMeta(6, 'zh').year, '古代');

  // 2. Mount popover with outer shell + unlocked elements + Orchestrator
  const popperWrap = doc.createElement('div');
  popperWrap.setAttribute('data-radix-popper-content-wrapper', '');
  popperWrap._rect = { left: 180, top: 180, width: 700, height: 420, right: 880, bottom: 600 };
  const shell = doc.createElement('div');
  shell._rect = { left: 180, top: 180, width: 700, height: 420, right: 880, bottom: 600 };
  const menu = doc.createElement('div');
  menu.setAttribute('role', 'menu');
  menu._rect = { left: 180, top: 180, width: 700, height: 420, right: 880, bottom: 600 };

  const mkRow = (txt, opts = {}) => {
    const b = doc.createElement('button');
    b.setAttribute('role', 'menuitem');
    if (opts.active) b.setAttribute('aria-checked', 'true');
    if (opts.hasSub) b.setAttribute('aria-haspopup', 'menu');
    if (opts.title) b.setAttribute('title', opts.title);
    b.textContent = txt;
    menu.appendChild(b);
    return b;
  };

  mkRow('Gemini 4 Hydrogen 低 新', { hasSub: true });
  mkRow('Gemini 4 Carbon 中 新', { hasSub: true });
  const neRow = mkRow('Gemini 4 Neon · 超高 新', { active: true, hasSub: true });
  mkRow('编排器 Gemini 4 Neon · 超高 新', {
    hasSub: true,
    title: 'Gemini 4 Neon that may offload routine steps to Gemini 4 Hydrogen (Medium).'
  });
  mkRow('Claude Opus 5.5 中 新', { hasSub: true });
  shell.appendChild(menu);
  popperWrap.appendChild(shell);
  doc.body.appendChild(popperWrap);

  let neSubPopper = null;
  let neHighPicked = 0;
  neRow.addEventListener('pointerenter', () => {
    if (neSubPopper && neSubPopper.isConnected) return;
    neSubPopper = doc.createElement('div');
    neSubPopper.setAttribute('data-radix-popper-content-wrapper', '');
    const subM = doc.createElement('div');
    subM.setAttribute('role', 'menu');
    subM.setAttribute('data-slot', 'dropdown-menu-sub-content');
    ['Low', 'Medium', 'High', 'Extra High'].forEach((lbl) => {
      const ob = doc.createElement('button');
      ob.setAttribute('role', 'menuitemradio');
      ob.textContent = lbl;
      if (lbl === 'High') {
        ob.addEventListener('click', () => {
          neHighPicked++;
          if (neSubPopper && neSubPopper.parentNode) neSubPopper.parentNode.removeChild(neSubPopper);
        });
      }
      subM.appendChild(ob);
    });
    neSubPopper.appendChild(subM);
    doc.body.appendChild(neSubPopper);
  });

  const cleanup = api.startRuntime();
  const root = menu.querySelector('.ag-pt-root');
  const inspector = menu.querySelector('.ag-pt-inspector');
  assert.ok(root && inspector);

  // 3. Background optical-bench vertical emission lines SVG + no tile spectrum rim + orbital excitation level 4
  const specBar = inspector.querySelector('.ag-pt-spectrum-bar');
  assert.ok(specBar, 'Inspector must render background atomic emission line container for element');
  assert.equal(specBar.getAttribute('data-ag-pt-spectrum-z'), '10');
  assert.equal(specBar.getAttribute('data-ag-pt-spectrum-nm'), '540,585,603,614,627,640,651,693');
  assert.equal(specBar.getAttribute('data-ag-pt-spectrum-kind'), 'lines');
  assert.ok(specBar.querySelector('svg.ag-pt-spectrum-svg'), 'Emission spectrum must render vertical slit lines SVG');
  assert.equal(specBar.querySelectorAll('line.ag-pt-spec-slit').length, 8, 'Neon must render 8 vertical emission slit lines');
  assert.equal(
    inspector.querySelector('.ag-pt-insp-specimen').style.getPropertyValue('--ag-pt-spectrum-grad'),
    '',
    'Element specimen square must not carry a separate spectrum bar'
  );
  assert.equal(inspector.querySelector('.ag-pt-insp-watermark--atom').getAttribute('data-ag-pt-energy'), '4');
  assert.ok(inspector.querySelector('.ag-pt-atom-excited-ring'), 'Extra High effort must render excited outer orbital ring');

  // 4. Physics Archive flip via top-right button AND Tab key
  const flipBtn = inspector.querySelector('[data-ag-pt-action="toggle-archive"]');
  assert.ok(flipBtn, 'Inspector must render Archive flip button for elements');
  assert.equal(inspector.getAttribute('data-ag-pt-face'), 'front');
  flipBtn.click();
  assert.equal(inspector.getAttribute('data-ag-pt-face'), 'archive');
  assert.equal(inspector.querySelector('.ag-pt-archive-config').textContent, '1s² 2s² 2p⁶');
  assert.ok(inspector.querySelector('.ag-pt-archive-note').textContent.includes('霓虹'));

  let tabPrevented = false;
  mockWin.dispatchEvent({
    type: 'keydown',
    key: 'Tab',
    preventDefault() {
      tabPrevented = true;
    },
    stopPropagation() {}
  });
  assert.equal(tabPrevented, true, 'Tab key must flip Physics Archive face cleanly');
  assert.equal(inspector.getAttribute('data-ag-pt-face'), 'front');

  // 5. Orchestrator Molecular Bond SVG + toggle to Chemical Formula & back
  const orchChip = menu.querySelector('.ag-pt-dock-chip.is-orchestrator');
  orchChip.dispatchEvent({ type: 'mouseenter' });
  const orchWm = inspector.querySelector('.ag-pt-insp-watermark--formula');
  assert.ok(orchWm);
  assert.equal(orchWm.getAttribute('data-ag-pt-formula'), 'Ne_X+H_M');
  assert.equal(orchWm.getAttribute('data-ag-pt-orch-viz'), 'bond');
  assert.equal(inspector.getAttribute('data-ag-pt-has-bond'), '1');
  const bondSvg = orchWm.querySelector('svg.ag-pt-bond-svg');
  assert.ok(bondSvg, 'Orchestrator dual-model must render Molecular Bond SVG');
  assert.equal(bondSvg.getAttribute('data-ag-pt-bond-order'), '4', 'Extra High primary must render bond order 4');
  assert.equal(orchWm.querySelector('svg.ag-pt-atom-svg'), null, 'Orchestrator must never use ag-pt-atom-svg');

  orchWm.click();
  assert.equal(storageMap.get('ag_pt_orch_viz'), 'formula');
  assert.equal(inspector.querySelector('.ag-pt-insp-watermark--formula').getAttribute('data-ag-pt-orch-viz'), 'formula');
  assert.equal(inspector.hasAttribute('data-ag-pt-has-bond'), false);
  inspector.querySelector('.ag-pt-insp-watermark--formula').click();
  assert.equal(storageMap.get('ag_pt_orch_viz'), 'bond');
  assert.equal(inspector.querySelector('.ag-pt-insp-watermark--formula').getAttribute('data-ag-pt-orch-viz'), 'bond');

  // 6. 2-Skin toggle (lab <-> mendeleev 1869 kraft manuscript) & Russian calligraphy hooks
  const skinBtn = root.querySelector('[data-ag-pt-action="cycle-skin"]');
  assert.ok(skinBtn);
  assert.equal(root.querySelector('.ag-pt-ms-title').textContent, 'Опытъ системы элементовъ');
  assert.equal(root.querySelector('.ag-pt-ms-stamp').textContent, '1869 · СПб');
  assert.equal(inspector.querySelector('.ag-pt-insp-ru').textContent, 'Неонъ');
  assert.equal(root.getAttribute('data-ag-pt-skin'), 'lab');
  assert.equal(shell.getAttribute('data-ag-pt-skin'), 'lab');
  skinBtn.click();
  assert.equal(root.getAttribute('data-ag-pt-skin'), 'mendeleev');
  assert.equal(menu.getAttribute('data-ag-pt-skin'), 'mendeleev');
  assert.equal(shell.getAttribute('data-ag-pt-skin'), 'mendeleev');
  assert.equal(storageMap.get('ag_pt_skin'), 'mendeleev');
  skinBtn.click();
  assert.equal(root.getAttribute('data-ag-pt-skin'), 'lab');
  assert.equal(shell.getAttribute('data-ag-pt-skin'), 'lab');
  assert.equal(storageMap.get('ag_pt_skin'), 'lab');

  // 7. Quantum jump triggers cleanly on effort selection without interfering with native click
  const neTile = menu.querySelector('[data-ag-pt-z="10"]');
  neTile.dispatchEvent({
    type: 'contextmenu',
    clientX: 460,
    clientY: 220,
    preventDefault() {},
    stopPropagation() {},
    stopImmediatePropagation() {}
  });
  // While effort menu is open, Tab must NOT flip inspector
  let tabWhileMenu = false;
  mockWin.dispatchEvent({
    type: 'keydown',
    key: 'Tab',
    preventDefault() {
      tabWhileMenu = true;
    },
    stopPropagation() {}
  });
  assert.equal(tabWhileMenu, false, 'Tab must be ignored while effort context menu is open');

  doc.querySelector('.ag-pt-effort-menu [data-ag-pt-effort-key="high"]').click();
  assert.equal(neHighPicked, 1, 'Effort click must still forward cleanly with quantum jump enabled');
  assert.equal(inspector.getAttribute('data-ag-pt-quantum-jump'), '1', 'Picking effort must trigger quantum jump pulse');

  // 8. Clean teardown strips data-ag-pt-skin and window Tab listener
  cleanup();
  assert.equal(menu.hasAttribute('data-ag-pt-skin'), false);
  assert.equal(shell.hasAttribute('data-ag-pt-skin'), false);
  assert.equal(winListeners.get('keydown').size, 0, 'Global Tab listener must be detached on cleanup');
});

test('Productivity #5: Chemical Symbol Keyboard Summoning (ne4/h1/c3/op3/or4) and Arrow Grid Roaming', () => {
  const { doc } = createDomMock();
  doc.documentElement.setAttribute('data-ag-lang', 'zh-CN');
  const storageMap = new Map();
  const winListeners = new Map();
  const mockWin = {
    innerWidth: 1280,
    innerHeight: 800,
    addEventListener(type, fn) {
      if (!winListeners.has(type)) winListeners.set(type, new Set());
      winListeners.get(type).add(fn);
    },
    removeEventListener(type, fn) {
      if (winListeners.has(type)) winListeners.get(type).delete(fn);
    },
    dispatchEvent(ev) {
      const list = winListeners.get(ev.type);
      if (list) for (const fn of [...list]) fn(ev);
    }
  };
  const { api } = loadRuntimeWithContext({
    document: doc,
    addEventListener: mockWin.addEventListener,
    removeEventListener: mockWin.removeEventListener,
    innerWidth: 1280,
    innerHeight: 800,
    localStorage: {
      getItem: (k) => (storageMap.has(k) ? storageMap.get(k) : null),
      setItem: (k, v) => storageMap.set(k, String(v)),
      removeItem: (k) => storageMap.delete(k)
    }
  });

  // 1. Pure parser unit tests
  const mockElMap = {
    1: { parsed: { cleanName: 'Gemini 4 Hydrogen', element: api.ELEMENTS_BY_Z[1] } },
    6: { parsed: { cleanName: 'Gemini 4 Carbon', element: api.ELEMENTS_BY_Z[6] } },
    10: { parsed: { cleanName: 'Gemini 4 Neon', element: api.ELEMENTS_BY_Z[10] } }
  };
  const mockDock = [
    { parsed: { cleanName: '编排器 Gemini 4 Neon · 超高', isOrchestrator: true, element: api.ELEMENTS_BY_Z[10] } },
    { parsed: { cleanName: 'Claude Opus 5.5', isOrchestrator: false, family: 'claude' } },
    { parsed: { cleanName: 'Claude Sonnet 5.5', isOrchestrator: false, family: 'claude' } }
  ];

  const mNe4 = api.parseKeyboardSummonQuery('ne4', mockElMap, mockDock);
  assert.equal(mNe4.elMeta.z, 10);
  assert.equal(mNe4.effortKey, 'extra-high');

  const mNex = api.parseKeyboardSummonQuery('nex', mockElMap, mockDock);
  assert.equal(mNex.elMeta.z, 10);
  assert.equal(mNex.effortKey, 'extra-high');

  const mNPrefix = api.parseKeyboardSummonQuery('n', mockElMap, mockDock);
  assert.equal(mNPrefix.elMeta.z, 10, 'Single "n" should smartly prefer unlocked 10 Ne over locked 7 N');

  const mH1 = api.parseKeyboardSummonQuery('h1', mockElMap, mockDock);
  assert.equal(mH1.elMeta.z, 1);
  assert.equal(mH1.effortKey, 'low');

  const mC3 = api.parseKeyboardSummonQuery('c3', mockElMap, mockDock);
  assert.equal(mC3.elMeta.z, 6);
  assert.equal(mC3.effortKey, 'high');

  const mOp3 = api.parseKeyboardSummonQuery('op3', mockElMap, mockDock);
  assert.equal(mOp3.kind, 'dock');
  assert.equal(mOp3.modelEntry.parsed.cleanName, 'Claude Opus 5.5');
  assert.equal(mOp3.effortKey, 'high');

  const mSo = api.parseKeyboardSummonQuery('so', mockElMap, mockDock);
  assert.equal(mSo.modelEntry.parsed.cleanName, 'Claude Sonnet 5.5');

  const mOr4 = api.parseKeyboardSummonQuery('or4', mockElMap, mockDock);
  assert.equal(mOr4.kind, 'orchestrator');
  assert.equal(mOr4.effortKey, 'extra-high');

  // Exact locked elements like He and Au must still inspect the real element
  const mHe = api.parseKeyboardSummonQuery('he', mockElMap, mockDock);
  assert.equal(mHe.elMeta.z, 2);
  assert.equal(mHe.modelEntry, null);
  const mAu = api.parseKeyboardSummonQuery('au', mockElMap, mockDock);
  assert.equal(mAu.elMeta.z, 79);
  assert.equal(mAu.modelEntry, null);

  // Arrow navigation leaps cleanly across center cavity (1 H -> 2 He, 4 Be -> 5 B, 1 H down -> 3 Li)
  assert.equal(api.findNextElementInDirection(1, 'ArrowRight', 3).z, 2);
  assert.equal(api.findNextElementInDirection(4, 'ArrowRight', 3).z, 5);
  assert.equal(api.findNextElementInDirection(5, 'ArrowLeft', 3).z, 4);
  assert.equal(api.findNextElementInDirection(1, 'ArrowDown', 3).z, 3);
  assert.equal(api.findNextElementInDirection(10, 'ArrowUp', 3).z, 2);

  // 2. Live DOM test: typing "h1" + Enter triggers Hydrogen Low directly (zero main-row fallback!)
  const menu = doc.createElement('div');
  menu.setAttribute('role', 'menu');
  const picks = [];
  const mainClicks = [];

  const mkRow = (txt, opts = {}) => {
    const b = doc.createElement('button');
    b.setAttribute('role', 'menuitem');
    b.textContent = txt;
    if (opts.active) b.setAttribute('aria-checked', 'true');
    if (opts.hasSub) b.setAttribute('aria-haspopup', 'menu');
    b.addEventListener('click', () => mainClicks.push(txt));
    menu.appendChild(b);
    return b;
  };
  const hRow = mkRow('Gemini 4 Hydrogen 中 新', { hasSub: true });
  const cRow = mkRow('Gemini 4 Carbon 中 新', { hasSub: true });
  const neRow = mkRow('Gemini 4 Neon · 超高 新', { active: true, hasSub: true });
  mkRow('Claude Opus 5.5 中 新', { hasSub: true });
  doc.body.appendChild(menu);

  let activeSub = null;
  const attachEffortSub = (rowEl, modelTag) => {
    rowEl.addEventListener('pointerenter', () => {
      if (activeSub && activeSub.parentNode) activeSub.parentNode.removeChild(activeSub);
      const wrap = doc.createElement('div');
      wrap.setAttribute('data-radix-popper-content-wrapper', '');
      const subM = doc.createElement('div');
      subM.setAttribute('role', 'menu');
      subM.setAttribute('data-slot', 'dropdown-menu-sub-content');
      ['Low', 'Medium', 'High', 'Extra High'].forEach((lbl) => {
        const ob = doc.createElement('button');
        ob.setAttribute('role', 'menuitemradio');
        ob.textContent = lbl;
        ob.addEventListener('click', () => {
          picks.push({ model: modelTag, effort: lbl });
          if (wrap.parentNode) wrap.parentNode.removeChild(wrap);
        });
        subM.appendChild(ob);
      });
      wrap.appendChild(subM);
      doc.body.appendChild(wrap);
      activeSub = wrap;
    });
  };
  attachEffortSub(hRow, 'H');
  attachEffortSub(cRow, 'C');
  attachEffortSub(neRow, 'Ne');

  const cleanup = api.startRuntime();
  const fireKey = (key) => {
    let prevented = false;
    mockWin.dispatchEvent({
      type: 'keydown',
      key,
      preventDefault() {
        prevented = true;
      },
      stopPropagation() {}
    });
    return prevented;
  };

  // Type "h1" -> HUD shows ready target & focuses 1 H tile
  assert.equal(fireKey('h'), true);
  assert.equal(fireKey('1'), true);
  const hud = menu.querySelector('.ag-pt-kb-hud');
  assert.equal(hud.hidden, false);
  assert.equal(hud.getAttribute('data-ag-pt-kb-state'), 'ready');
  assert.ok(hud.textContent.includes('h1'));
  assert.ok(menu.querySelector('[data-ag-pt-z="1"]').classList.contains('ag-pt-cell--kb-focus'));

  // Press Enter -> executes Hydrogen Low directly with 0 main-row clicks
  assert.equal(fireKey('Enter'), true);
  assert.equal(hud.hidden, true);
  assert.deepEqual(picks, [{ model: 'H', effort: 'Low' }]);
  assert.deepEqual(mainClicks, [], 'Direct keyboard effort switch must not click main model row');

  // Escape clears non-empty buffer without closing popover, then lets empty-buffer Escape pass through
  assert.equal(fireKey('c'), true);
  assert.equal(hud.hidden, false);
  assert.equal(fireKey('Escape'), true, 'Escape with active summon buffer must consume event & clear buffer');
  assert.equal(hud.hidden, true);
  assert.equal(fireKey('Escape'), false, 'Escape with empty buffer must pass through to close popover');

  // ArrowRight from Ne (10) -> wraps to row 3 col 1 (11 Na); ArrowLeft -> returns to 10 Ne
  assert.equal(fireKey('ArrowLeft'), true);
  assert.ok(menu.querySelector('.ag-pt-cell--kb-focus'));

  cleanup();
  assert.equal(winListeners.get('keydown').size, 0);
});

test('Productivity #6: Custom 1-Click Chemical Recipes, Right-Click Effort Pinning, FIFO 3-Slot Cap, and Orchestrator L3 Execution', () => {
  const { doc } = createDomMock();
  doc.documentElement.setAttribute('data-ag-lang', 'zh-CN');
  const storageMap = new Map();
  const { api } = loadRuntimeWithContext({
    document: doc,
    window: { innerWidth: 1280, innerHeight: 800, addEventListener() {}, removeEventListener() {} },
    localStorage: {
      getItem: (k) => (storageMap.has(k) ? storageMap.get(k) : null),
      setItem: (k, v) => storageMap.set(k, String(v)),
      removeItem: (k) => storageMap.delete(k)
    }
  });

  const menu = doc.createElement('div');
  menu.setAttribute('role', 'menu');
  const picks = [];

  const mkRow = (txt, opts = {}) => {
    const b = doc.createElement('button');
    b.setAttribute('role', 'menuitem');
    b.textContent = txt;
    if (opts.active) b.setAttribute('aria-checked', 'true');
    if (opts.hasSub) b.setAttribute('aria-haspopup', 'menu');
    b.addEventListener('click', () => picks.push({ direct: txt }));
    menu.appendChild(b);
    return b;
  };
  const hRow = mkRow('Gemini 4 Hydrogen 低 新', { hasSub: true });
  const cRow = mkRow('Gemini 4 Carbon 中 新', { hasSub: true });
  const neRow = mkRow('Gemini 4 Neon · 超高 新', { active: true, hasSub: true });
  const orchRow = mkRow('编排器 Gemini 4 Neon · 超高 新', { hasSub: true });
  mkRow('Claude Opus 5.5 中 新', { hasSub: true });
  doc.body.appendChild(menu);

  let subWrap = null;
  let l3Wrap = null;
  const clearSubs = () => {
    if (subWrap && subWrap.parentNode) subWrap.parentNode.removeChild(subWrap);
    if (l3Wrap && l3Wrap.parentNode) l3Wrap.parentNode.removeChild(l3Wrap);
    subWrap = null;
    l3Wrap = null;
  };
  const mountEffortSub = (rowEl, tag) => {
    rowEl.addEventListener('pointerenter', () => {
      clearSubs();
      subWrap = doc.createElement('div');
      subWrap.setAttribute('data-radix-popper-content-wrapper', '');
      const subM = doc.createElement('div');
      subM.setAttribute('role', 'menu');
      subM.setAttribute('data-slot', 'dropdown-menu-sub-content');
      ['Low', 'Medium', 'High', 'Extra High'].forEach((lbl) => {
        const ob = doc.createElement('button');
        ob.setAttribute('role', 'menuitemradio');
        ob.textContent = lbl;
        ob.addEventListener('click', () => {
          picks.push({ model: tag, effort: lbl });
          clearSubs();
        });
        subM.appendChild(ob);
      });
      subWrap.appendChild(subM);
      doc.body.appendChild(subWrap);
    });
  };
  mountEffortSub(hRow, 'H');
  mountEffortSub(cRow, 'C');
  mountEffortSub(neRow, 'Ne');

  // Orchestrator L2 -> L3 mock
  orchRow.addEventListener('pointerenter', () => {
    clearSubs();
    subWrap = doc.createElement('div');
    subWrap.setAttribute('data-radix-popper-content-wrapper', '');
    const l2M = doc.createElement('div');
    l2M.setAttribute('role', 'menu');
    l2M.setAttribute('data-slot', 'dropdown-menu-sub-content');
    const cSub = doc.createElement('button');
    cSub.setAttribute('role', 'menuitem');
    cSub.setAttribute('aria-haspopup', 'menu');
    cSub.textContent = 'Gemini 4 Carbon 中';
    cSub.addEventListener('pointerenter', () => {
      if (l3Wrap && l3Wrap.parentNode) l3Wrap.parentNode.removeChild(l3Wrap);
      l3Wrap = doc.createElement('div');
      l3Wrap.setAttribute('data-radix-popper-content-wrapper', '');
      const l3M = doc.createElement('div');
      l3M.setAttribute('role', 'menu');
      l3M.setAttribute('data-slot', 'dropdown-menu-sub-content');
      ['Low', 'Medium', 'High', 'Extra High'].forEach((lbl) => {
        const eb = doc.createElement('button');
        eb.setAttribute('role', 'menuitemradio');
        eb.textContent = lbl;
        eb.addEventListener('click', () => {
          picks.push({ orchModel: 'C', effort: lbl });
          clearSubs();
        });
        l3M.appendChild(eb);
      });
      l3Wrap.appendChild(l3M);
      doc.body.appendChild(l3Wrap);
    });
    l2M.appendChild(cSub);
    subWrap.appendChild(l2M);
    doc.body.appendChild(subWrap);
  });

  const cleanup = api.startRuntime();

  // 1. Auto-derived 3 smart default recipes (H·低, Ne·超高 [active!], 编排)
  const initialPills = Array.from(menu.querySelectorAll('.ag-pt-recipe-pill'));
  assert.equal(initialPills.length, 3, 'Should mount 3 smart default recipe pills');
  assert.deepEqual(
    initialPills.map((p) => p.getAttribute('data-ag-pt-recipe-id')),
    ['el:1:low', 'el:10:extra-high', 'orch::']
  );
  assert.deepEqual(
    initialPills.map((p) => p.querySelector('.ag-pt-recipe-text').textContent),
    ['H·低', 'Ne·超高', '编排']
  );
  assert.equal(initialPills[1].classList.contains('is-active'), true, 'Active Ne·超高 recipe must be highlighted');

  // 2. 1-Click recipe pill triggers H·低 directly via race-proof direct switch
  initialPills[0].querySelector('.ag-pt-recipe-trigger').click();
  assert.deepEqual(picks, [{ model: 'H', effort: 'Low' }]);

  // 3. Pin a new recipe (C · 高) from Right-Click Effort Menu -> enforces FIFO 3-slot cap (evicts oldest el:1:low)
  menu.querySelector('[data-ag-pt-z="6"]').dispatchEvent({
    type: 'contextmenu',
    clientX: 420,
    clientY: 220,
    preventDefault() {},
    stopPropagation() {},
    stopImmediatePropagation() {}
  });
  const cHighPin = doc.querySelector('.ag-pt-effort-menu [data-ag-pt-action="pin-recipe"][data-ag-pt-effort-key="high"]');
  assert.ok(cHighPin, 'Effort menu must render Pin button next to each effort option');
  assert.equal(cHighPin.getAttribute('data-ag-pt-pinned'), '0');
  cHighPin.click();
  assert.equal(cHighPin.getAttribute('data-ag-pt-pinned'), '1');
  const afterPinIds = Array.from(menu.querySelectorAll('.ag-pt-recipe-pill')).map((p) =>
    p.getAttribute('data-ag-pt-recipe-id')
  );
  assert.deepEqual(afterPinIds, ['el:10:extra-high', 'orch::', 'el:6:high']);

  // 4. Pin Orchestrator L3 (编排:C·高) and verify 1-click L2->L3 execution!
  menu.querySelector('.ag-pt-dock-chip.is-orchestrator').dispatchEvent({
    type: 'contextmenu',
    clientX: 300,
    clientY: 360,
    preventDefault() {},
    stopPropagation() {},
    stopImmediatePropagation() {}
  });
  doc.querySelector('.ag-pt-effort-menu [data-ag-pt-drill-model="Gemini 4 Carbon"]').click();
  const orchCHighPin = doc.querySelector(
    '.ag-pt-effort-menu [data-ag-pt-action="pin-recipe"][data-ag-pt-effort-key="high"]'
  );
  assert.ok(orchCHighPin, 'Orchestrator L3 effort menu must also support pinning');
  orchCHighPin.click();

  const orchPill = menu.querySelector('.ag-pt-recipe-pill[data-ag-pt-recipe-id="orch:z6:high"]');
  assert.ok(orchPill, 'Pinned Orchestrator L3 recipe pill must appear in recipe bar');
  assert.ok(orchPill.textContent.includes('编排:C·高'));
  orchPill.querySelector('.ag-pt-recipe-trigger').click();
  assert.deepEqual(picks[picks.length - 1], { orchModel: 'C', effort: 'High' });

  // 5. Delete all 3 recipes via × buttons -> shows Restore Presets button -> clicking restores 3 defaults
  while (menu.querySelector('.ag-pt-recipe-del')) {
    menu.querySelector('.ag-pt-recipe-del').click();
  }
  assert.equal(menu.querySelectorAll('.ag-pt-recipe-pill').length, 0);
  const restoreBtn = menu.querySelector('[data-ag-pt-action="restore-recipes"]');
  assert.ok(restoreBtn, 'Emptying all recipes must show Restore Presets pill');
  restoreBtn.click();
  assert.equal(menu.querySelectorAll('.ag-pt-recipe-pill').length, 3);

  cleanup();
});

test('Productivity #7 (Local Only): Pure local usage heatmap, composition bar, toggle persistence, and reset', () => {
  const { doc } = createDomMock();
  doc.documentElement.setAttribute('data-ag-lang', 'zh-CN');
  const storageMap = new Map();
  const { api } = loadRuntimeWithContext({
    document: doc,
    window: { innerWidth: 1280, innerHeight: 800, addEventListener() {}, removeEventListener() {} },
    localStorage: {
      getItem: (k) => (storageMap.has(k) ? storageMap.get(k) : null),
      setItem: (k, v) => storageMap.set(k, String(v)),
      removeItem: (k) => storageMap.delete(k)
    }
  });

  // 1. Pure computation verification
  const mockStats = { total: 20, counts: { 'el:10': 12, 'el:1': 5, orch: 3 } };
  const heat = api.computeHeatLevels(mockStats);
  assert.equal(heat.maxCount, 12);
  assert.equal(heat.levels['el:10'], 4);
  assert.equal(heat.levels['el:1'], 2);
  assert.equal(heat.levels.orch, 1);

  const comp = api.computeUsageComposition(mockStats, 'zh');
  assert.equal(comp.total, 20);
  assert.equal(comp.items.length, 3);
  assert.equal(comp.items[0].label, 'Ne');
  assert.equal(comp.items[0].pct, 60);
  assert.equal(comp.items.reduce((s, it) => s + it.pct, 0), 100);

  // 2. DOM integration: clicks record local usage, toggle lights up tiles + composition bar, Reset clears cleanly
  const menu = doc.createElement('div');
  menu.setAttribute('role', 'menu');
  const mkRow = (txt, opts = {}) => {
    const b = doc.createElement('button');
    b.setAttribute('role', 'menuitem');
    b.textContent = txt;
    if (opts.active) b.setAttribute('aria-checked', 'true');
    menu.appendChild(b);
    return b;
  };
  mkRow('Gemini 4 Hydrogen 低 新');
  mkRow('Gemini 4 Carbon 中 新');
  mkRow('Gemini 4 Neon · 超高 新', { active: true });
  mkRow('编排器 Gemini 4 Neon · 超高 新');
  doc.body.appendChild(menu);

  const cleanup = api.startRuntime();
  const root = menu.querySelector('.ag-pt-root');
  const heatBtn = menu.querySelector('[data-ag-pt-action="toggle-heatmap"]');
  const heatPanel = menu.querySelector('.ag-pt-heat-panel');
  assert.ok(heatBtn && heatPanel);
  assert.equal(root.getAttribute('data-ag-pt-heatmap'), '0');
  assert.equal(heatPanel.hidden, true);

  // Record 3 Ne clicks + 1 H click + 1 Orchestrator click
  const neTile = menu.querySelector('[data-ag-pt-z="10"]');
  const hTile = menu.querySelector('[data-ag-pt-z="1"]');
  const orchChip = menu.querySelector('.ag-pt-dock-chip.is-orchestrator');
  neTile.click();
  neTile.click();
  neTile.click();
  hTile.click();
  orchChip.click();

  const savedStats = api.readUsageStats();
  assert.equal(savedStats.total, 5);
  assert.equal(savedStats.counts['el:10'], 3);
  assert.equal(savedStats.counts['el:1'], 1);
  assert.equal(savedStats.counts.orch, 1);

  // Toggle heatmap ON -> tiles & dock light up and composition bar displays percentages
  heatBtn.click();
  assert.equal(root.getAttribute('data-ag-pt-heatmap'), '1');
  assert.equal(storageMap.get('ag_pt_heatmap'), '1');
  assert.equal(heatPanel.hidden, false);
  assert.equal(neTile.getAttribute('data-ag-pt-heat'), '4');
  assert.equal(hTile.getAttribute('data-ag-pt-heat'), '2');
  assert.equal(orchChip.getAttribute('data-ag-pt-heat'), '2');
  assert.ok(heatPanel.textContent.includes('Ne 60%'));
  assert.ok(heatPanel.textContent.includes('本地 5 次'));

  // Click Reset -> clears localStorage & removes tile heat attributes
  menu.querySelector('[data-ag-pt-action="reset-usage"]').click();
  assert.equal(api.readUsageStats().total, 0);
  assert.equal(neTile.hasAttribute('data-ag-pt-heat'), false);
  assert.ok(heatPanel.textContent.includes('尚未记录切换'));

  // Toggle heatmap OFF -> hides panel and persists
  heatBtn.click();
  assert.equal(root.getAttribute('data-ag-pt-heatmap'), '0');
  assert.equal(heatPanel.hidden, true);
  assert.equal(storageMap.get('ag_pt_heatmap'), '0');

  cleanup();
});

test('Playfulness #8: Model Chronicles (H/He/C/Ne, retired Ar, restricted Ti), Mendeleev eponym (101 Md), and Elemental Dex discovery', () => {
  const { doc } = createDomMock();
  doc.documentElement.setAttribute('data-ag-lang', 'zh-CN');
  const storageMap = new Map();
  const { api } = loadRuntimeWithContext({
    document: doc,
    window: { innerWidth: 1280, innerHeight: 800, addEventListener() {}, removeEventListener() {} },
    localStorage: {
      getItem: (k) => (storageMap.has(k) ? storageMap.get(k) : null),
      setItem: (k, v) => storageMap.set(k, String(v)),
      removeItem: (k) => storageMap.delete(k)
    }
  });

  // 1. Official element model chronicles, versionless element matching (Gemini Titanium / Gemini Helium), & Mendeleev eponym
  assert.equal(api.getLockedElementEasterEgg, undefined, 'Geek easter-egg helper must be removed');
  assert.equal(api.getElementChronicle(1, 'zh').released, '2026-11-12');
  const heChron = api.getElementChronicle(2, 'zh');
  assert.equal(heChron.model, 'Gemini Helium');
  assert.equal(heChron.released, '2026-12-18');
  assert.equal(heChron.status, 'active');
  assert.equal(api.getElementChronicle(6, 'zh').released, '2026-11-10');
  assert.equal(api.getElementChronicle(10, 'zh').released, '2026-11-18');
  const arChron = api.getElementChronicle(18, 'zh');
  assert.equal(arChron.status, 'retired');
  assert.equal(arChron.released, '2026-09-30');
  assert.equal(arChron.retired, '2026-12-15');
  assert.equal(arChron.successor, 'Carbon');
  const tiChron = api.getElementChronicle(22, 'zh');
  assert.equal(tiChron.status, 'restricted');
  assert.equal(tiChron.model, 'Gemini Titanium');
  assert.equal(tiChron.released, '2026-12-16');
  assert.equal(tiChron.program, 'Fairwind Beacon');
  assert.equal(api.getElementChronicle(92, 'zh'), null);
  assert.equal(api.isMendeleevEponym(101), true);
  assert.equal(api.isMendeleevEponym(92), false);

  // Versionless Gemini element names (EN & ZH) match cleanly for Titanium & upcoming Helium
  assert.equal(api.matchElementFromName('Gemini Titanium').z, 22);
  assert.equal(api.matchElementFromName('Gemini 钛').z, 22);
  assert.equal(api.matchElementFromName('Gemini Helium').z, 2);
  assert.equal(api.matchElementFromName('Gemini 氦').z, 2);

  // 2. First run quietly initializes Dex baseline without firing false-alarm discovery banner
  const menu = doc.createElement('div');
  menu.setAttribute('role', 'menu');
  const mkRow = (txt, active = false) => {
    const b = doc.createElement('button');
    b.setAttribute('role', 'menuitem');
    b.textContent = txt;
    if (active) b.setAttribute('aria-checked', 'true');
    menu.appendChild(b);
    return b;
  };
  mkRow('Gemini 4 Hydrogen 低 新');
  mkRow('Gemini 4 Carbon 中 新');
  mkRow('Gemini 4 Neon · 超高 新', true);
  doc.body.appendChild(menu);

  const cleanup1 = api.startRuntime();
  assert.equal(menu.querySelector('.ag-pt-dex-banner'), null, 'First run must silently initialize baseline with no false banner');

  // Active 10 Ne shows official chronicle release date on Front face and in Physics Archive
  const neChronDate = menu.querySelector('.ag-pt-hint-chronicle');
  assert.ok(neChronDate, 'Active chronicled element must show release date on Front face');
  assert.equal(neChronDate.getAttribute('data-ag-pt-chronicle-date'), '2026-11-18');
  menu.querySelector('[data-ag-pt-action="toggle-archive"]').click();
  const neDexChip = menu.querySelector('.ag-pt-archive-dex');
  assert.ok(neDexChip, 'Active chronicled element Physics Archive must show official ship date');
  assert.equal(neDexChip.getAttribute('data-ag-pt-first-seen'), '2026-11-18');
  assert.ok(neDexChip.textContent.includes('发布'));
  menu.querySelector('[data-ag-pt-action="toggle-archive"]').click();

  // Retired 18 Ar tile & Inspector (Front + Archive) in default 1-18 view
  const arTile = menu.querySelector('[data-ag-pt-z="18"]');
  assert.ok(arTile);
  assert.equal(arTile.getAttribute('data-ag-pt-retired'), '1');
  assert.ok(arTile.querySelector('.ag-pt-cell-retdot'), 'Retired 18 Ar tile must render subtle archival marker');
  arTile.dispatchEvent({ type: 'mouseover', bubbles: true });
  assert.equal(menu.querySelector('[data-ag-pt-status="retired"]').textContent, '已下线');
  assert.equal(menu.querySelector('.ag-pt-insp-model').textContent, 'Gemini 4 Argon');
  assert.equal(menu.querySelector('[data-ag-pt-chronicle-badge="retired"]').textContent, '2026.09–12');
  const arHint = menu.querySelector('.ag-pt-insp-hint');
  assert.equal(arHint.getAttribute('data-ag-pt-chronicle'), 'retired');
  assert.ok(arHint.textContent.includes('2026-09-30') && arHint.textContent.includes('2026-12-15'));

  menu.querySelector('[data-ag-pt-action="toggle-archive"]').click();
  const arArchiveChip = menu.querySelector('.ag-pt-archive-dex--retired');
  assert.ok(arArchiveChip, 'Retired 18 Ar Archive face must show service span chip');
  assert.equal(arArchiveChip.getAttribute('data-ag-pt-first-seen'), '2026-09-30');
  assert.equal(arArchiveChip.getAttribute('data-ag-pt-retired'), '2026-12-15');
  assert.ok(arArchiveChip.textContent.includes('09.30–12.15'));
  assert.ok(menu.querySelector('.ag-pt-archive-note').textContent.includes('Carbon'));
  menu.querySelector('[data-ag-pt-action="toggle-archive"]').click();

  // Switch to 1-118: check restricted 22 Ti, clean locked 92 U, and Mendeleev eponym 101 Md
  menu.querySelector('[data-ag-pt-action="scale-full"]').click();

  const tiTile = menu.querySelector('[data-ag-pt-z="22"]');
  assert.ok(tiTile);
  assert.equal(tiTile.getAttribute('data-ag-pt-restricted'), '1');
  assert.ok(tiTile.querySelector('.ag-pt-cell-resdot'), 'Restricted 22 Ti tile must render subtle ◇ marker');
  tiTile.dispatchEvent({ type: 'mouseover', bubbles: true });
  assert.equal(menu.querySelector('[data-ag-pt-status="restricted"]').textContent, '受限开放');
  assert.equal(menu.querySelector('.ag-pt-insp-model').textContent, 'Gemini Titanium');
  assert.equal(menu.querySelector('[data-ag-pt-chronicle-badge="restricted"]').textContent, '2026.12');
  const tiHint = menu.querySelector('.ag-pt-insp-hint');
  assert.equal(tiHint.getAttribute('data-ag-pt-chronicle'), 'restricted');
  assert.ok(tiHint.textContent.includes('2026-12-16') && tiHint.textContent.includes('Fairwind Beacon'));

  menu.querySelector('[data-ag-pt-action="toggle-archive"]').click();
  const tiArchiveChip = menu.querySelector('.ag-pt-archive-dex--restricted');
  assert.ok(tiArchiveChip, 'Restricted 22 Ti Archive face must show restricted ship chip');
  assert.equal(tiArchiveChip.getAttribute('data-ag-pt-first-seen'), '2026-12-16');
  assert.ok(tiArchiveChip.textContent.includes('受限') && tiArchiveChip.textContent.includes('12-16'));
  assert.ok(menu.querySelector('.ag-pt-archive-note').textContent.includes('Fairwind Beacon'));
  menu.querySelector('[data-ag-pt-action="toggle-archive"]').click();

  const uTile = menu.querySelector('[data-ag-pt-z="92"]');
  assert.ok(uTile);
  uTile.dispatchEvent({ type: 'mouseover', bubbles: true });
  const uHint = menu.querySelector('.ag-pt-insp-hint');
  assert.equal(uHint.hasAttribute('data-ag-pt-easter-egg'), false);
  assert.equal(uHint.textContent, '暂未在当前账户模型列表中开放');

  const mdTile = menu.querySelector('[data-ag-pt-z="101"]');
  assert.ok(mdTile);
  assert.equal(mdTile.getAttribute('data-ag-pt-eponym'), 'mendeleev');
  assert.ok(mdTile.querySelector('.ag-pt-cell-eponym'), '101 Md tile must show subtle Mendeleev crest');
  mdTile.dispatchEvent({ type: 'mouseover', bubbles: true });
  assert.equal(menu.querySelector('[data-ag-pt-eponym-badge="mendeleev"]').textContent, '✦ 门捷列夫冠名');
  assert.ok(menu.querySelector('[data-ag-pt-eponym-note="mendeleev"]').textContent.includes('门捷列夫'));

  menu.querySelector('[data-ag-pt-action="toggle-archive"]').click();
  const mdArchiveChip = menu.querySelector('.ag-pt-archive-dex--eponym');
  assert.ok(mdArchiveChip && mdArchiveChip.textContent.includes('门捷列夫'));
  menu.querySelector('[data-ag-pt-action="toggle-archive"]').click();
  cleanup1();

  // 3. Second run with newly unlocked elements (2 He & 79 Au, plus authorized 22 Ti) -> triggers ✨ synthesis discovery banner!
  mkRow('Gemini Helium 低 新');
  mkRow('Gemini Titanium 中 新');
  mkRow('Gemini 4 Gold 高 新');
  const cleanup2 = api.startRuntime();
  const banner = menu.querySelector('.ag-pt-dex-banner');
  assert.ok(banner, 'Newly unlocked element must trigger Elemental Dex synthesis discovery banner');
  assert.ok(banner.textContent.includes('2 He'));
  assert.ok(banner.textContent.includes('等 3 项'));

  // Clicking discovery banner inspects 2 He (shows official 2026-12-18 chronicle on Front & Archive);
  // unchronicled 79 Au shows local Elemental Dex 收录 date in Physics Archive
  menu.querySelector('[data-ag-pt-action="inspect-discovery"]').click();
  assert.equal(menu.querySelector('[data-ag-pt-z="2"]').getAttribute('data-ag-pt-newly-synthesized'), '1');
  assert.ok(menu.querySelector('.ag-pt-insp-model').textContent.includes('Helium'));
  assert.equal(menu.querySelector('.ag-pt-hint-chronicle').getAttribute('data-ag-pt-chronicle-date'), '2026-12-18');
  menu.querySelector('[data-ag-pt-action="toggle-archive"]').click();
  const heChip = menu.querySelector('.ag-pt-archive-dex');
  assert.ok(heChip && heChip.textContent.includes('发布') && heChip.textContent.includes('12-18'));
  assert.equal(heChip.getAttribute('data-ag-pt-first-seen'), '2026-12-18');
  menu.querySelector('[data-ag-pt-action="toggle-archive"]').click();

  // When 22 Ti IS unlocked in an authorized account, it renders as normal unlocked (no restricted badge) with official release date
  menu.querySelector('[data-ag-pt-action="scale-full"]').click();
  const tiUnlockedTile = menu.querySelector('[data-ag-pt-z="22"]');
  assert.equal(tiUnlockedTile.hasAttribute('data-ag-pt-restricted'), false);
  tiUnlockedTile.dispatchEvent({ type: 'mouseover', bubbles: true });
  assert.equal(menu.querySelector('[data-ag-pt-status="restricted"]'), null);
  assert.equal(menu.querySelector('.ag-pt-hint-chronicle').getAttribute('data-ag-pt-chronicle-date'), '2026-12-16');

  // Unchronicled newly unlocked 79 Au records local Seen (收录) date in Physics Archive
  const auTile = menu.querySelector('[data-ag-pt-z="79"]');
  auTile.dispatchEvent({ type: 'mouseover', bubbles: true });
  menu.querySelector('[data-ag-pt-action="toggle-archive"]').click();
  const auDex = menu.querySelector('.ag-pt-archive-dex');
  assert.ok(auDex && auDex.textContent.includes('收录'));
  assert.match(auDex.getAttribute('data-ag-pt-first-seen'), /^\d{4}-\d{2}-\d{2}$/);
  menu.querySelector('[data-ag-pt-action="toggle-archive"]').click();

  // Dismissing banner removes it cleanly
  menu.querySelector('[data-ag-pt-action="dismiss-discovery"]').click();
  assert.equal(menu.querySelector('.ag-pt-dex-banner'), null);

  cleanup2();
});

test('1-18 <-> 1-118 Scale Switch: 3-layer shell, two-step Radix Popper sync, & trigger active matching', () => {
  const { doc } = createDomMock();
  doc.documentElement.setAttribute('data-ag-lang', 'zh-CN');
  const storageMap = new Map();
  const observedPoppers = [];

  class MockMutationObserver {
    constructor(cb) {
      this.cb = cb;
      this.target = null;
      this.disconnected = false;
    }
    observe(target, opts) {
      this.target = target;
      if (target && target.hasAttribute && target.hasAttribute('data-radix-popper-content-wrapper')) {
        observedPoppers.push(this);
      }
      this.opts = opts;
    }
    disconnect() {
      this.disconnected = true;
    }
    takeRecords() {
      return [];
    }
  }

  let vpHeight = 900;
  const { api } = loadRuntimeWithContext({
    document: doc,
    MutationObserver: MockMutationObserver,
    getComputedStyle: (el) => ({
      position: el === popper ? 'fixed' : 'static',
      display: el === contentsWrap ? 'contents' : 'block'
    }),
    innerWidth: 1280,
    innerHeight: 900,
    requestAnimationFrame: (cb) => {
      cb();
      return 1;
    },
    cancelAnimationFrame: () => {},
    localStorage: {
      getItem: (k) => (storageMap.has(k) ? storageMap.get(k) : null),
      setItem: (k, v) => storageMap.set(k, String(v)),
      removeItem: (k) => storageMap.delete(k)
    }
  });

  // Trigger button with versionless name + adjacent effort span (no space in textContent)
  const triggerBtn = doc.createElement('button');
  triggerBtn.setAttribute('data-testid', 'model-selector-trigger');
  const trigNameSpan = doc.createElement('span');
  trigNameSpan.textContent = 'Gemini Neon';
  const trigEffSpan = doc.createElement('span');
  trigEffSpan.textContent = '超高';
  triggerBtn.appendChild(trigNameSpan);
  triggerBtn.appendChild(trigEffSpan);
  doc.body.appendChild(triggerBtn);

  // Simulate 3-layer nested shell + display:contents FocusScope + stale outer host attr
  var popper = doc.createElement('div');
  popper.setAttribute('data-radix-popper-content-wrapper', '');
  popper.setAttribute('style', 'position: fixed; left: 0px; top: 0px; transform: translate(260px, 490px);');

  const outerCard = doc.createElement('div');
  outerCard.setAttribute('data-side', 'top');
  // Deliberately plant a stale compact host marker on an outer wrapper to verify it gets stripped
  outerCard.setAttribute('data-ag-pt-host', '1');
  outerCard.setAttribute('data-ag-pt-scale', 'compact');

  var contentsWrap = doc.createElement('div');
  const midWrap = doc.createElement('div');
  const innerWrap = doc.createElement('div');

  const menu = doc.createElement('div');
  menu.setAttribute('role', 'menu');
  menu.setAttribute('data-side', 'top');

  const mkRow = (txt) => {
    const b = doc.createElement('button');
    b.setAttribute('role', 'menuitem');
    b.setAttribute('aria-haspopup', 'menu');
    b.textContent = txt;
    menu.appendChild(b);
    return b;
  };
  mkRow('Gemini Hydrogen 低 新');
  mkRow('Gemini Helium 高 新');
  mkRow('Gemini Carbon 中 新');
  mkRow('Gemini Neon 超高 新');
  mkRow('编排器 Gemini Neon · 超高 新');
  mkRow('Claude Opus 5.5 中 新');

  innerWrap.appendChild(menu);
  midWrap.appendChild(innerWrap);
  contentsWrap.appendChild(midWrap);
  outerCard.appendChild(contentsWrap);
  popper.appendChild(outerCard);
  doc.body.appendChild(popper);

  let popperY = 490; // 800 - 310 (compact)
  const parseShiftY = (el) => {
    const tr = el.style.getPropertyValue('translate');
    if (!tr) return 0;
    const parts = tr.trim().split(/\s+/);
    return parseFloat(parts[1] || '0') || 0;
  };
  const currentHeight = () => (menu.getAttribute('data-ag-pt-scale') === 'full' ? 620 : 310);

  popper.getBoundingClientRect = () => {
    const h = currentHeight();
    return { left: 260, top: popperY, width: 742, height: h, right: 1002, bottom: popperY + h };
  };
  outerCard.getBoundingClientRect = () => {
    const h = currentHeight();
    const sy = parseShiftY(outerCard);
    return { left: 260, top: popperY + sy, width: 742, height: h, right: 1002, bottom: popperY + h + sy };
  };
  contentsWrap.getBoundingClientRect = () => ({ left: 0, top: 0, width: 0, height: 0, right: 0, bottom: 0 });
  midWrap.getBoundingClientRect = () => outerCard.getBoundingClientRect();
  innerWrap.getBoundingClientRect = () => outerCard.getBoundingClientRect();
  menu.getBoundingClientRect = () => outerCard.getBoundingClientRect();

  const cleanup = api.startRuntime();

  // 0. Shell collection must walk past display:contents and pick true outermost visual shell (outerCard)
  assert.equal(outerCard.getAttribute('data-ag-pt-shell'), '1');
  assert.equal(outerCard.getAttribute('data-ag-pt-clamp-target'), '1');
  assert.equal(outerCard.hasAttribute('data-ag-pt-host'), false, 'Stale outer host attr must be stripped');
  assert.equal(outerCard.hasAttribute('data-ag-pt-scale'), false, 'Stale outer scale attr must be stripped');
  assert.equal(contentsWrap.hasAttribute('data-ag-pt-shell'), false, 'display:contents wrapper must be skipped');
  assert.equal(midWrap.getAttribute('data-ag-pt-shell'), '1');
  assert.equal(midWrap.hasAttribute('data-ag-pt-clamp-target'), false);
  assert.equal(innerWrap.getAttribute('data-ag-pt-shell'), '1');
  assert.equal(innerWrap.hasAttribute('data-ag-pt-clamp-target'), false);
  assert.equal(popper.getAttribute('data-ag-pt-popper'), '1');
  assert.equal(observedPoppers.length, 1, 'Popper style MutationObserver must be attached to Radix popper wrapper');
  const popperObs = observedPoppers[0];

  // Active model matching from adjacent-span trigger "Gemini Neon" + "超高"
  const neCell = menu.querySelector('[data-ag-pt-z="10"]');
  assert.ok(neCell && neCell.classList.contains('ag-pt-cell--active'), '10 Ne must be marked active from trigger text');
  assert.ok(neCell.querySelector('.ag-pt-cell-check'), 'Active 10 Ne must display check mark');
  const orchChip = menu.querySelector('.ag-pt-dock-chip.is-orchestrator');
  assert.ok(orchChip && !orchChip.classList.contains('is-active'), 'Orchestrator must NOT falsely match non-orch trigger');

  assert.equal(outerCard.style.getPropertyValue('translate'), '');
  assert.equal(outerCard.getBoundingClientRect().top, 490);
  assert.equal(outerCard.getBoundingClientRect().bottom, 800);

  // 1. Click 1-118: deferVertical must NOT inject premature negative translateY while waiting for Radix
  const rootEl = menu.querySelector('.ag-pt-root');
  const gridEl = menu.querySelector('.ag-pt-grid');
  menu.querySelector('[data-ag-pt-action="scale-full"]').click();
  assert.equal(rootEl.getAttribute('data-ag-pt-scale'), 'full');
  assert.equal(gridEl.getAttribute('data-ag-pt-scale'), 'full');
  assert.equal(gridEl.getAttribute('data-ag-pt-max-row'), '10');
  assert.equal(menu.querySelectorAll('.ag-pt-cell').length, 118, 'All 118 element cells must mount in 1-118');
  assert.equal(
    outerCard.style.getPropertyValue('translate'),
    '',
    'Must NOT apply premature negative translateY before Radix updates transform (prevents detachment & upward jump)'
  );

  // 2. Step 1 non-positional Radix mutation (--radix-popper-available-height) must be ignored!
  popper.setAttribute(
    'style',
    'position: fixed; left: 0px; top: 0px; transform: translate(260px, 490px); --radix-popper-available-height: 520px;'
  );
  popperObs.cb([{ type: 'attributes', attributeName: 'style', target: popper }]);
  assert.equal(
    outerCard.style.getPropertyValue('translate'),
    '',
    'Non-positional Radix CSS variable update must not trigger premature vertical jump'
  );

  // 3. Step 2 positional Radix mutation moves popperY = 800 - 620 = 180 -> reconciles cleanly at 0 translate
  popperY = 180;
  popper.setAttribute(
    'style',
    'position: fixed; left: 0px; top: 0px; transform: translate(260px, 180px); --radix-popper-available-height: 520px;'
  );
  popperObs.cb([{ type: 'attributes', attributeName: 'style', target: popper }]);
  assert.equal(outerCard.style.getPropertyValue('translate'), '');
  assert.equal(outerCard.getBoundingClientRect().top, 180);
  assert.equal(outerCard.getBoundingClientRect().bottom, 800);

  // 4. If Radix pushes top above viewport (popperY = -40), positional sync clamps cleanly to top = 14px
  popperY = -40;
  popper.setAttribute('style', 'position: fixed; left: 0px; top: 0px; transform: translate(260px, -40px);');
  popperObs.cb([{ type: 'attributes', attributeName: 'style', target: popper }]);
  assert.equal(outerCard.style.getPropertyValue('translate'), '0px 54px');
  assert.equal(outerCard.getBoundingClientRect().top, 14);

  // 5. Switch back 1-118 -> 1-18 while popperY is still -40: keeps header safely at top=14 (never flashes offscreen), then clears to '' once popper moves to 490
  menu.querySelector('[data-ag-pt-action="scale-compact"]').click();
  assert.equal(rootEl.getAttribute('data-ag-pt-scale'), 'compact');
  assert.equal(
    outerCard.style.getPropertyValue('translate'),
    '0px 54px',
    'Positive top-margin clamp must keep header inside viewport while popperY is still -40'
  );
  assert.equal(outerCard.getBoundingClientRect().top, 14);

  popperY = 490;
  popper.setAttribute('style', 'position: fixed; left: 0px; top: 0px; transform: translate(260px, 490px);');
  popperObs.cb([{ type: 'attributes', attributeName: 'style', target: popper }]);
  assert.equal(outerCard.style.getPropertyValue('translate'), '');
  assert.equal(outerCard.getBoundingClientRect().top, 490);
  assert.equal(outerCard.getBoundingClientRect().bottom, 800);

  // 6. Cleanup disconnects popper sync observer cleanly
  cleanup();
  assert.equal(popperObs.disconnected, true, 'Cleanup must disconnect popper style MutationObserver');
});
