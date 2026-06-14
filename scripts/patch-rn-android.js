/**
 * NDK 26 patch + RN Android fixes. Called before every native build.
 * Fixes std::format crash with NDK 26 and refreshes prefab cache patches.
 */
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const OLD = 'return std::format("{}%", dimension.value);';
const NEW = 'return std::to_string(dimension.value) + "%";';
const OLD_RE = /return\s+std::format\("\{\}%",\s*dimension\.value\);/g;

function hasStdFormatBug(text) {
  return (
    text.includes(OLD) ||
    /return\s+std::format\("\{\}%",\s*dimension\.value\);/.test(text)
  );
}

function patchFile(file) {
  const before = fs.readFileSync(file, 'utf8');
  if (!hasStdFormatBug(before)) {
    return before.includes(NEW) ? 'ok' : 'skip';
  }
  OLD_RE.lastIndex = 0;
  const after = before.replace(OLD_RE, NEW).replaceAll(OLD, NEW);
  fs.writeFileSync(file, after);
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
      if (e.name === '.git' || e.name === 'node_modules') continue;
      findGraphicsConversions(full, maxDepth, depth + 1, out);
    } else if (e.name === 'graphicsConversions.h') {
      out.push(full);
    }
  }
  return out;
}

function gradleCacheRoots() {
  const roots = new Set();
  const home = process.env.USERPROFILE || process.env.HOME || '';
  if (process.env.GRADLE_USER_HOME) {
    roots.add(path.join(process.env.GRADLE_USER_HOME, 'caches'));
  }
  if (home) {
    roots.add(path.join(home, '.gradle', 'caches'));
  }
  const tempRoots = [
    process.env.LOCALAPPDATA,
    process.env.TEMP,
    process.env.TMP,
  ].filter(Boolean);
  for (const temp of tempRoots) {
    const sandbox = path.join(temp, 'cursor-sandbox-cache');
    if (!fs.existsSync(sandbox)) continue;
    try {
      for (const entry of fs.readdirSync(sandbox, { withFileTypes: true })) {
        if (!entry.isDirectory()) continue;
        roots.add(path.join(sandbox, entry.name, 'gradle', 'caches'));
      }
    } catch {
      /* ignore */
    }
  }
  return [...roots].filter((r) => fs.existsSync(r));
}

function collectTargets() {
  const targets = new Set();
  const seeds = [path.join(root, 'node_modules', 'react-native'), ...gradleCacheRoots()];
  for (const seed of seeds) {
    const depth = seed.includes('caches') ? 30 : 20;
    findGraphicsConversions(seed, depth).forEach((f) => targets.add(f));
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

function findUnpatched() {
  const bad = [];
  const seeds = [path.join(root, 'node_modules', 'react-native'), ...gradleCacheRoots()];
  for (const seed of seeds) {
    const depth = seed.includes('caches') ? 30 : 20;
    for (const file of findGraphicsConversions(seed, depth)) {
      try {
        if (hasStdFormatBug(fs.readFileSync(file, 'utf8'))) bad.push(file);
      } catch {
        /* ignore */
      }
    }
  }
  return bad;
}

function patchUntilClean() {
  let totalPatched = 0;
  let totalOk = 0;

  for (let round = 0; round < 12; round++) {
    const targets = collectTargets();
    let roundPatched = 0;

    for (const file of targets) {
      try {
        const r = patchFile(file);
        if (r === 'patched') {
          roundPatched++;
          totalPatched++;
          console.log('SignSpeak: patched', file);
        } else if (r === 'ok') {
          totalOk++;
        }
      } catch (e) {
        console.warn('SignSpeak: skip', file, e.message);
      }
    }

    const remaining = findUnpatched();
    if (remaining.length === 0) {
      console.log(
        `SignSpeak: done (${totalPatched} patched, ${totalOk} already ok, round ${round + 1})`,
      );
      return;
    }

    if (roundPatched === 0 && remaining.length > 0) {
      for (const file of remaining) {
        try {
          const r = patchFile(file);
          if (r === 'patched') {
            totalPatched++;
            console.log('SignSpeak: patched (sweep)', file);
          }
        } catch (e) {
          console.warn('SignSpeak: sweep skip', file, e.message);
        }
      }
      if (findUnpatched().length === 0) {
        console.log(`SignSpeak: done after sweep (${totalPatched} patched)`);
        return;
      }
    }
  }

  const stillBad = findUnpatched();
  if (stillBad.length) {
    console.error('SignSpeak: FAILED — std::format still present after patch:');
    stillBad.forEach((f) => console.error('  ', f));
    process.exit(1);
  }
}

function main() {
  const noWipe = process.argv.includes('--no-wipe');
  patchUntilClean();
  if (!noWipe) wipeAppCxx();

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
