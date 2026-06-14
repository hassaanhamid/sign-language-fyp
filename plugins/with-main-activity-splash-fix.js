const { withMainActivity } = require('@expo/config-plugins');

/**
 * Expo config plugin — removes broken expo-splash-screen hook from MainActivity.
 * Prevents release APK crash (SplashScreenOptions NoClassDefFoundError).
 */
function withMainActivitySplashFix(config) {
  return withMainActivity(config, (config) => {
    let contents = config.modResults.contents;

    contents = contents.replace(
      /import expo\.modules\.splashscreen\.SplashScreenManager\r?\n/,
      '',
    );

    contents = contents.replace(
      /\r?\n\s*\/\/ @generated begin expo-splashscreen[\s\S]*?\/\/ @generated end expo-splashscreen/,
      '',
    );

    config.modResults.contents = contents;
    return config;
  });
}

module.exports = withMainActivitySplashFix;
