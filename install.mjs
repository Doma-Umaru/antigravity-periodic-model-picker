#!/usr/bin/env node
/**
 * Idempotent installer CLI for Antigravity Periodic Model Picker (v1.0.0)
 * Targets chuanban-antigravity-theme-patch `user/custom.js` and `user/custom.css`.
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const PLUGIN_VERSION = '1.3.0';
const START_MARKER = '/* __AG_PLUGIN_PERIODIC_MODEL_PICKER_START__ */';
const END_MARKER = '/* __AG_PLUGIN_PERIODIC_MODEL_PICKER_END__ */';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

function getDefaultTargetDir() {
  return path.join(os.homedir(), '.gemini', 'antigravity', 'theme-patch', 'user');
}

function parseArgs(argv) {
  const args = argv.slice(2);
  let command = 'status';
  let targetDir = getDefaultTargetDir();
  let json = false;
  let createDir = false;

  for (let i = 0; i < args.length; i++) {
    const token = args[i];
    if (!token.startsWith('-') && (token === 'install' || token === 'uninstall' || token === 'status')) {
      command = token;
    } else if (token === '--target-dir' && i + 1 < args.length) {
      targetDir = path.resolve(args[++i]);
    } else if (token.startsWith('--target-dir=')) {
      targetDir = path.resolve(token.slice('--target-dir='.length));
    } else if (token === '--json') {
      json = true;
    } else if (token === '--create-dir') {
      createDir = true;
    } else if (token === '-h' || token === '--help') {
      command = 'help';
    }
  }

  return { command, targetDir, json, createDir };
}

function buildJsBlock(jsContent) {
  return [
    START_MARKER,
    `/* Antigravity Periodic Model Picker v${PLUGIN_VERSION} */`,
    jsContent.trimEnd(),
    END_MARKER
  ].join('\n');
}

function buildCssBlock(cssContent) {
  return [
    START_MARKER,
    `/* Antigravity Periodic Model Picker v${PLUGIN_VERSION} */`,
    cssContent.trimEnd(),
    END_MARKER
  ].join('\n');
}

function escapeRegExp(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

const MARKER_BLOCK_RE = new RegExp(
  escapeRegExp(START_MARKER) + '[\\s\\S]*?' + escapeRegExp(END_MARKER),
  'g'
);

function hasMarkerBlock(text) {
  return text.includes(START_MARKER) && text.includes(END_MARKER);
}

function extractVersion(text) {
  const m = text.match(/Antigravity Periodic Model Picker v([^\s*]+)/);
  return m ? m[1] : null;
}

function upsertMarkedBlock(existingText, blockText) {
  const normalized = existingText.replace(/\r\n/g, '\n');
  if (hasMarkerBlock(normalized)) {
    let replaced = false;
    const next = normalized.replace(MARKER_BLOCK_RE, () => {
      if (!replaced) {
        replaced = true;
        return blockText;
      }
      return '';
    });
    return next.replace(/\n{3,}/g, '\n\n').trimEnd() + '\n';
  }

  const trimmed = normalized.trimEnd();
  if (!trimmed) {
    return blockText + '\n';
  }
  return trimmed + '\n\n' + blockText + '\n';
}

function removeMarkedBlock(existingText) {
  const normalized = existingText.replace(/\r\n/g, '\n');
  if (!hasMarkerBlock(normalized)) {
    return existingText;
  }
  const stripped = normalized.replace(MARKER_BLOCK_RE, '');
  const collapsed = stripped
    .replace(/\n{3,}/g, '\n\n')
    .replace(/^\n+/, '')
    .trimEnd();
  return collapsed ? collapsed + '\n' : '';
}

function writeAtomic(filePath, content) {
  const dir = path.dirname(filePath);
  const tmpPath = path.join(dir, `.tmp-${path.basename(filePath)}-${process.pid}-${Date.now()}`);
  fs.writeFileSync(tmpPath, content, 'utf8');
  try {
    fs.renameSync(tmpPath, filePath);
  } catch (err) {
    try {
      fs.writeFileSync(filePath, content, 'utf8');
    } finally {
      if (fs.existsSync(tmpPath)) {
        try {
          fs.unlinkSync(tmpPath);
        } catch {}
      }
    }
  }
}

function readConfigWarnings(targetDir) {
  const configPath = path.join(targetDir, 'config.json');
  const warnings = [];
  let configSummary = null;

  if (!fs.existsSync(configPath)) {
    return { configExists: false, configSummary, warnings };
  }

  try {
    const raw = fs.readFileSync(configPath, 'utf8');
    const cfg = JSON.parse(raw);
    const modules = cfg && typeof cfg.modules === 'object' ? cfg.modules : {};
    configSummary = {
      enabled: cfg.enabled !== false,
      customJs: modules.customJs !== false,
      customCss: modules.customCss !== false
    };
    if (cfg.enabled === false) {
      warnings.push('user/config.json has "enabled": false — theme-patch is currently disabled.');
    }
    if (modules.customJs === false) {
      warnings.push('user/config.json has "modules.customJs": false — custom.js will not execute.');
    }
    if (modules.customCss === false) {
      warnings.push('user/config.json has "modules.customCss": false — custom.css will not be injected.');
    }
  } catch (err) {
    warnings.push(`Could not parse user/config.json: ${err.message}`);
  }

  return { configExists: true, configSummary, warnings };
}

function doStatus(targetDir) {
  const jsPath = path.join(targetDir, 'custom.js');
  const cssPath = path.join(targetDir, 'custom.css');
  const jsText = fs.existsSync(jsPath) ? fs.readFileSync(jsPath, 'utf8') : '';
  const cssText = fs.existsSync(cssPath) ? fs.readFileSync(cssPath, 'utf8') : '';

  const jsInstalled = hasMarkerBlock(jsText);
  const cssInstalled = hasMarkerBlock(cssText);
  const cfg = readConfigWarnings(targetDir);

  return {
    ok: true,
    action: 'status',
    targetDir,
    targetExists: fs.existsSync(targetDir),
    installed: jsInstalled && cssInstalled,
    jsInstalled,
    cssInstalled,
    version: extractVersion(jsText) || extractVersion(cssText) || null,
    configExists: cfg.configExists,
    configSummary: cfg.configSummary,
    warnings: cfg.warnings
  };
}

function doInstall(targetDir, createDir) {
  if (!fs.existsSync(targetDir)) {
    if (!createDir) {
      return {
        ok: false,
        action: 'install',
        targetDir,
        error:
          `Target directory not found: ${targetDir}. ` +
          'Please install chuanban-antigravity-theme-patch first, or pass --target-dir <dir> [--create-dir].'
      };
    }
    fs.mkdirSync(targetDir, { recursive: true });
  }

  const jsAssetPath = path.join(__dirname, 'periodic-model-picker.js');
  const cssAssetPath = path.join(__dirname, 'periodic-model-picker.css');
  const jsSource = fs.readFileSync(jsAssetPath, 'utf8');
  const cssSource = fs.readFileSync(cssAssetPath, 'utf8');

  const jsPath = path.join(targetDir, 'custom.js');
  const cssPath = path.join(targetDir, 'custom.css');
  const jsBakPath = path.join(targetDir, 'custom.js.periodic-picker.bak');
  const cssBakPath = path.join(targetDir, 'custom.css.periodic-picker.bak');

  const prevJs = fs.existsSync(jsPath) ? fs.readFileSync(jsPath, 'utf8') : '';
  const prevCss = fs.existsSync(cssPath) ? fs.readFileSync(cssPath, 'utf8') : '';

  if (fs.existsSync(jsPath) && !hasMarkerBlock(prevJs) && !fs.existsSync(jsBakPath)) {
    writeAtomic(jsBakPath, prevJs);
  }
  if (fs.existsSync(cssPath) && !hasMarkerBlock(prevCss) && !fs.existsSync(cssBakPath)) {
    writeAtomic(cssBakPath, prevCss);
  }

  const nextJs = upsertMarkedBlock(prevJs, buildJsBlock(jsSource));
  const nextCss = upsertMarkedBlock(prevCss, buildCssBlock(cssSource));

  writeAtomic(jsPath, nextJs);
  writeAtomic(cssPath, nextCss);

  const cfg = readConfigWarnings(targetDir);

  return {
    ok: true,
    action: 'install',
    version: PLUGIN_VERSION,
    targetDir,
    filesUpdated: [jsPath, cssPath],
    backupsCreated: [
      fs.existsSync(jsBakPath) ? jsBakPath : null,
      fs.existsSync(cssBakPath) ? cssBakPath : null
    ].filter(Boolean),
    warnings: cfg.warnings,
    note: 'chuanban-antigravity-theme-patch hot-reloads user/* within ~2.5s without restarting Antigravity.'
  };
}

function doUninstall(targetDir) {
  if (!fs.existsSync(targetDir)) {
    return {
      ok: true,
      action: 'uninstall',
      targetDir,
      removed: false,
      note: 'Target directory does not exist; nothing to remove.'
    };
  }

  const jsPath = path.join(targetDir, 'custom.js');
  const cssPath = path.join(targetDir, 'custom.css');
  let removedJs = false;
  let removedCss = false;

  if (fs.existsSync(jsPath)) {
    const prev = fs.readFileSync(jsPath, 'utf8');
    if (hasMarkerBlock(prev)) {
      writeAtomic(jsPath, removeMarkedBlock(prev));
      removedJs = true;
    }
  }
  if (fs.existsSync(cssPath)) {
    const prev = fs.readFileSync(cssPath, 'utf8');
    if (hasMarkerBlock(prev)) {
      writeAtomic(cssPath, removeMarkedBlock(prev));
      removedCss = true;
    }
  }

  return {
    ok: true,
    action: 'uninstall',
    targetDir,
    removed: removedJs || removedCss,
    removedJs,
    removedCss,
    note: 'Marker blocks stripped cleanly; existing user customizations preserved.'
  };
}

function printHelp() {
  console.log(`Antigravity Periodic Model Picker Installer v${PLUGIN_VERSION}

Usage:
  node install.mjs install   [--target-dir <dir>] [--create-dir] [--json]
  node install.mjs uninstall [--target-dir <dir>] [--json]
  node install.mjs status    [--target-dir <dir>] [--json]

Default target dir:
  ${getDefaultTargetDir()}`);
}

const opts = parseArgs(process.argv);
if (opts.command === 'help') {
  printHelp();
  process.exit(0);
}

let result;
if (opts.command === 'install') {
  result = doInstall(opts.targetDir, opts.createDir);
} else if (opts.command === 'uninstall') {
  result = doUninstall(opts.targetDir);
} else {
  result = doStatus(opts.targetDir);
}

if (opts.json) {
  console.log(JSON.stringify(result, null, 2));
} else if (!result.ok) {
  console.error(`[Error] ${result.error}`);
} else if (result.action === 'install') {
  console.log(`Installed Antigravity Periodic Model Picker v${result.version} -> ${result.targetDir}`);
  if (result.warnings && result.warnings.length > 0) {
    for (const w of result.warnings) console.warn(`[Warning] ${w}`);
  }
  console.log(result.note);
} else if (result.action === 'uninstall') {
  console.log(
    result.removed
      ? `Uninstalled Antigravity Periodic Model Picker from ${result.targetDir}`
      : `Not installed in ${result.targetDir}`
  );
} else {
  console.log(
    `Status (${result.targetDir}): ${result.installed ? `installed (v${result.version || 'unknown'})` : 'not installed'}`
  );
  if (result.warnings && result.warnings.length > 0) {
    for (const w of result.warnings) console.warn(`[Warning] ${w}`);
  }
}

process.exit(result.ok ? 0 : 1);
