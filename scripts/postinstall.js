/** Runs after npm install — patches RN Android + reminds to run setup for models. */
require('./patch-rn-android');
console.log('SignSpeak: run npm run setup to copy your .tflite model');
