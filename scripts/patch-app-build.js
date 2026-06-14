#!/usr/bin/env node
/** Post-prebuild patches for reliable release APK (expo-modules-core + version). */
const fs = require('fs');
const path = require('path');

const gradlePath = path.join(__dirname, '..', 'android', 'app', 'build.gradle');
if (!fs.existsSync(gradlePath)) {
  console.log('patch-app-build: android/app/build.gradle not found');
  process.exit(0);
}

let src = fs.readFileSync(gradlePath, 'utf8');
let changed = false;

if (!src.includes('multiDexEnabled true')) {
  src = src.replace(
    /defaultConfig\s*\{/,
    `defaultConfig {
        multiDexEnabled true`,
  );
  changed = true;
}

if (!src.includes("project(':expo-modules-core')")) {
  src = src.replace(
    /dependencies\s*\{/,
    `dependencies {
    implementation project(':expo-modules-core')`,
  );
  changed = true;
}

if (!src.includes('androidx.multidex:multidex')) {
  src = src.replace(
    /dependencies\s*\{/,
    `dependencies {
    implementation 'androidx.multidex:multidex:2.0.1'`,
  );
  changed = true;
}

const versionBlock = `versionCode 3
        versionName "1.0.2"`;
if (!src.includes('versionCode 3')) {
  src = src.replace(/versionCode\s+\d+[\s\S]*?versionName\s+"[^"]+"/, versionBlock);
  changed = true;
}

if (changed) {
  fs.writeFileSync(gradlePath, src);
  console.log('patch-app-build: multidex + expo-modules-core + version 1.0.2');
} else {
  console.log('patch-app-build: already patched');
}
