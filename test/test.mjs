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
  makeRow('编排器 Gemini 4 Neon · 超高 新', false, true);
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

  // Footer untouched
  assert.equal(usageBtn.hasAttribute('data-ag-pt-native-row'), false);
  assert.equal(upgradeBtn.hasAttribute('data-ag-pt-native-row'), false);
  assert.equal(header.getAttribute('data-ag-pt-native-header'), '1');

  // Verify exactly 3 unlocked element tiles (H=1, C=6, Ne=10) and 3 dock chips
  const unlockedTiles = root.querySelectorAll('[data-ag-pt-unlocked="1"]');
  assert.equal(unlockedTiles.length, 3);
  const syms = unlockedTiles.map((t) => t.getAttribute('data-ag-pt-sym'));
  assert.deepEqual(syms, ['H', 'C', 'Ne']);

  const dockChips = root.querySelectorAll('.ag-pt-dock-chip');
  assert.equal(dockChips.length, 3);

  // Clicking Ne tile forwards click to native Gemini 4 Neon row and activates proxy rect
  const neTile = root.querySelector('[data-ag-pt-z="10"]');
  assert.ok(neTile);
  neTile._rect = { left: 420, top: 180, width: 34, height: 38, right: 454, bottom: 218 };
  menu._rect = { left: 100, top: 100, width: 680, height: 420, right: 780, bottom: 520 };
  neTile.click();

  assert.equal(clickedLog.length, 1);
  assert.equal(clickedLog[0], 'Gemini 4 Neon 中 新');
  assert.equal(neonRow.getAttribute('data-ag-pt-proxy-active'), '1');
  assert.equal(neonRow.style.getPropertyValue('--ag-pt-proxy-left'), '320px');

  // Switch to list mode and back, and compact mode
  menu.querySelector('[data-ag-pt-action="view-list"]').click();
  assert.equal(menu.getAttribute('data-ag-pt-mode'), 'list');
  menu.querySelector('[data-ag-pt-action="view-periodic"]').click();
  assert.equal(menu.getAttribute('data-ag-pt-mode'), 'periodic');

  menu.querySelector('[data-ag-pt-action="scale-compact"]').click();
  assert.equal(menu.getAttribute('data-ag-pt-scale'), 'compact');
  assert.equal(menu.querySelectorAll('.ag-pt-cell').length, 18, 'Compact 1-18 shows 18 elements when max unlocked z <= 18');

  // Duplicate element model preserves secondary variant in dock + heavy element auto-expands compact mode
  makeRow('Gemini 4.5 Neon', true);
  makeRow('Gemini 5 Gold', true);
  const found2 = api.findModelSelectorPopovers(doc);
  api.enhancePopover(menu, found2[0].rows, { viewMode: 'periodic', scaleMode: 'compact' });
  assert.equal(menu.querySelectorAll('.ag-pt-dock-chip').length, 4, 'Duplicate Neon row preserved in dock');
  assert.ok(menu.querySelector('[data-ag-pt-z="79"]'), 'Compact mode auto-expands up to Period 6 so Gold (z=79) stays visible');

  // Cleanup removes all plugin nodes and attributes
  cleanup();
  assert.equal(menu.querySelector('.ag-pt-root'), null);
  assert.equal(menu.hasAttribute('data-ag-pt-host'), false);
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

  // Shell & Popper & Host attributes set & synced; ONLY innerMenu gets clamp-target
  assert.equal(innerMenu.getAttribute('data-ag-pt-host'), '1');
  assert.equal(innerMenu.getAttribute('data-ag-pt-mode'), 'periodic');
  assert.equal(innerMenu.getAttribute('data-ag-pt-clamp-target'), '1');

  assert.equal(shell.getAttribute('data-ag-pt-shell'), '1');
  assert.equal(shell.getAttribute('data-ag-pt-mode'), 'periodic');
  assert.equal(shell.hasAttribute('data-ag-pt-clamp-target'), false);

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
    assert.equal(statusOut.version, '1.4.0');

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
