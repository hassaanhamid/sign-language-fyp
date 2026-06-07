/**
 * NDK 26 has no std::format. RN 0.81 uses it in graphicsConversions.h.
 * The Android compiler reads the copy in Gradle's react-android prefab cache.
 */
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const OLD = 'return std::format("{}%", dimension.value);';
const NEW = 'return std::to_string(dimension.value) + "%";';

function patchFile(file) {
  const before = fs.readFileSync(file, 'utf8');
  if (!before.includes(OLD)) {
    return before.includes(NEW) ? 'ok' : 'skip';
  }
  fs.writeFileSync(file, before.replace(OLD, NEW));
  return 'patched';
}

function findGraphicsConversions(rootDir, maxDepth, depth = 0, out = []) {
  if (depth > maxDepth || !rootDir || !fs.existsSync(rootDir)) return out;
  let entries;
  try {
    entries = fs.readdirSync(rootDir, { withFileTypes: true });
  } catch {
    return out;
  }
  for (const e of entries) {
    const full = path.join(rootDir, e.name);
    if (e.isDirectory()) {
      if (e.name === '.git') continue;
      findGraphicsConversions(full, maxDepth, depth + 1, out);
    } else if (e.name === 'graphicsConversions.h') {
      out.push(full);
    }
  }
  return out;
}

function collectTargets() {
  const targets = new Set();
  const seeds = [
    path.join(root, 'node_modules', 'react-native'),
    path.join(process.env.USERPROFILE || '', '.gradle', 'caches'),
  ];
  for (const seed of seeds) {
    findGraphicsConversions(seed, 16).forEach((f) => targets.add(f));
  }
  return targets;
}

function wipeAppCxx() {
  const cxx = path.join(root, 'android', 'app', '.cxx');
  if (fs.existsSync(cxx)) {
    fs.rmSync(cxx, { recursive: true, force: true });
    console.log('SignSpeak: removed android/app/.cxx');
  }
}

function main() {
  const targets = collectTargets();
  let patched = 0;
  let already = 0;
  const stillBad = [];

  for (const file of targets) {
    const r = patchFile(file);
    if (r === 'patched') {
      patched++;
      console.log('SignSpeak: patched', file);
    } else if (r === 'ok') {
      already++;
    } else if (fs.readFileSync(file, 'utf8').includes(OLD)) {
      stillBad.push(file);
    }
  }

  if (stillBad.length) {
    console.error('SignSpeak: FAILED — std::format still present in:');
    stillBad.forEach((f) => console.error('  ', f));
    process.exit(1);
  }

  if (patched === 0 && already === 0) {
    console.warn('SignSpeak: no graphicsConversions.h found (run npm install / build once)');
  } else {
    console.log(
      `SignSpeak: done (${patched} patched, ${already} already ok, ${targets.size} checked)`,
    );
  }

  if (patched > 0) {
    wipeAppCxx();
  }

  const tomlPath = path.join(root, 'node_modules', 'react-native', 'gradle', 'libs.versions.toml');
  if (fs.existsSync(tomlPath)) {
    const before = fs.readFileSync(tomlPath, 'utf8');
    const after = before.replace('ndkVersion = "27.1.12297006"', 'ndkVersion = "26.1.10909125"');
    if (before !== after) {
      fs.writeFileSync(tomlPath, after);
      console.log('SignSpeak: pinned NDK 26.1.10909125 in libs.versions.toml');
    }
  }
}

main();
