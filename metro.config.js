/** Metro bundler — allow .gif and .tflite as app assets. */
const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

if (!config.resolver.assetExts.includes('gif')) {
  config.resolver.assetExts.push('gif');
}
config.resolver.assetExts.push('tflite');

module.exports = config;
