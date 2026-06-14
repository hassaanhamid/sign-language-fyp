/**
 * TensorFlow.js platform shim for React Native (fetch + encode/decode).
 * Required if mediapipeHandDetector.ts is used; not needed for native TFLite path.
 */
import { fetch } from 'expo/fetch';
import * as tf from '@tensorflow/tfjs';
import type { Platform } from '@tensorflow/tfjs-core/dist/platforms/platform';

const httpFetch = fetch as typeof globalThis.fetch;

const platform: Platform = {
  fetch(path, init) {
    return httpFetch(path, init as RequestInit);
  },
  now() {
    return Date.now();
  },
  encode(text, encoding) {
    if (encoding !== 'utf-8' && encoding !== 'utf8') {
      throw new Error(`Unsupported encoding: ${encoding}`);
    }
    return new TextEncoder().encode(text);
  },
  decode(bytes, encoding) {
    return new TextDecoder(encoding).decode(bytes);
  },
  isTypedArray(a) {
    return (
      a instanceof Float32Array ||
      a instanceof Int32Array ||
      a instanceof Uint8Array ||
      a instanceof Uint8ClampedArray
    );
  },
};

if (typeof globalThis.fetch !== 'function') {
  globalThis.fetch = httpFetch;
}

tf.setPlatform('react-native', platform);
