const {
  withGradleProperties,
  withSettingsGradle,
  withAppBuildGradle,
} = require('@expo/config-plugins');

const NDK_VERSION = '26.1.10909125';
const PATCH_MARKER = 'SignSpeak: patch std::format';

/**
 * Expo SDK 54 ignores ndkVersion in expo-build-properties.
 * NDK comes from react-native/gradle/libs.versions.toml (27.x) via expoLibs catalog.
 * Also patches graphicsConversions.h before every CMake build (NDK 26 / std::format).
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

  config = withAppBuildGradle(config, (config) => {
    let contents = config.modResults.contents;
    if (contents.includes(PATCH_MARKER)) {
      return config;
    }

    contents += `

// ${PATCH_MARKER} before CMake (NDK 26 has no std::format)
afterEvaluate {
    tasks.configureEach { task ->
        if (task.name.contains("buildCMake")) {
            task.doFirst {
                exec {
                    workingDir rootDir.parentFile
                    commandLine "node", "scripts/patch-rn-android.js"
                }
            }
        }
    }
}
`;
    config.modResults.contents = contents;
    return config;
  });

  return config;
}

module.exports = withNdk26;
