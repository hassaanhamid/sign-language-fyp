const {
  withAppBuildGradle,
  withGradleProperties,
  withSettingsGradle,
  withProjectBuildGradle,
} = require('@expo/config-plugins');

const NDK_VERSION = '26.1.10909125';

/**
 * Expo config plugin — pin Android NDK to 26 (RN 0.81 compatibility).
 * Applied at prebuild; also see scripts/patch-rn-android.js.
 */
function withNdk26(config) {
  config = withGradleProperties(config, (config) => {
    config.modResults = config.modResults.filter(
      (item) => item.type !== 'property' || item.key !== 'android.ndkVersion',
    );
    config.modResults.push({
      type: 'property',
      key: 'android.ndkVersion',
      value: NDK_VERSION,
    });
    const arch = config.modResults.find(
      (item) => item.type === 'property' && item.key === 'reactNativeArchitectures',
    );
    if (arch) {
      arch.value = 'arm64-v8a';
    } else {
      config.modResults.push({
        type: 'property',
        key: 'reactNativeArchitectures',
        value: 'arm64-v8a',
      });
    }
    const upsert = (key, value) => {
      const existing = config.modResults.find(
        (item) => item.type === 'property' && item.key === key,
      );
      if (existing) {
        existing.value = value;
      } else {
        config.modResults.push({ type: 'property', key, value });
      }
    };
    upsert('org.gradle.parallel', 'false');
    upsert('org.gradle.workers.max', '1');
    upsert('kotlin.compiler.execution.strategy', 'in-process');
    return config;
  });

  config = withSettingsGradle(config, (config) => {
    let contents = config.modResults.contents;

    if (!contents.includes('version("ndkVersion"')) {
      contents = contents.replace(
        'expoAutolinking.useExpoVersionCatalog()',
        `expoAutolinking.useExpoVersionCatalog {
  version("ndkVersion", "${NDK_VERSION}")
}`,
      );
    }

    config.modResults.contents = contents;
    return config;
  });

  config = withProjectBuildGradle(config, (config) => {
    let contents = config.modResults.contents;
    contents = contents.replace(
      /ndkVersion\s*=\s*"27\.1\.12297006"/g,
      `ndkVersion = "${NDK_VERSION}"`,
    );
    if (!contents.includes(`ndkVersion = "${NDK_VERSION}"`)) {
      contents = contents.replace(
        /ndkVersion\s*=\s*"[^"]+"/,
        `ndkVersion = "${NDK_VERSION}"`,
      );
    }
    config.modResults.contents = contents;
    return config;
  });

  config = withProjectBuildGradle(config, (config) => {
    const marker = '// signspeak-patch-rn-headers';
    if (!config.modResults.contents.includes(marker)) {
      config.modResults.contents += `

${marker}
def signspeakPatchRnHeaders = {
  exec {
    workingDir rootDir.parentFile
    commandLine "node", "scripts/patch-rn-android.js", "--no-wipe"
  }
}

gradle.taskGraph.beforeTask { task ->
  def n = task.name.toLowerCase()
  if (n.contains("configurecmake") || n.contains("buildcmake") || n.contains("externalnativebuild")) {
    signspeakPatchRnHeaders()
  }
}

tasks.register("signspeakPatchRnHeaders") {
  outputs.upToDateWhen { false }
  doLast { signspeakPatchRnHeaders() }
}
`;
    }
    return config;
  });

  config = withAppBuildGradle(config, (config) => {
    const marker = '// signspeak-patch-rn-headers';
    if (!config.modResults.contents.includes(marker)) {
      config.modResults.contents += `

${marker}
tasks.named("preBuild").configure {
  dependsOn(rootProject.tasks.named("signspeakPatchRnHeaders"))
}
`;
    }
    return config;
  });

  return config;
}

module.exports = withNdk26;
