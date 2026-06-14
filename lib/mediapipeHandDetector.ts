/**
 * Alternate hand detector via MediaPipe TF.js (slow on device — not used in production).
 * Kept for experiments; SignCamera uses useNativeHandLandmarks instead.
 */
import '@/lib/setupTfjs';
import * as handPoseDetection from '@tensorflow-models/hand-pose-detection';
import '@tensorflow/tfjs-backend-cpu';
import * as tf from '@tensorflow/tfjs';
import { EncodingType, readAsStringAsync } from 'expo-file-system/legacy';
import jpeg from 'jpeg-js';
import type { HandKeypoint } from '@/lib/keypoints';
import { withTimeout } from '@/lib/withTimeout';

const DETECTOR_TIMEOUT_MS = 180_000;

let tfReady: Promise<void> | null = null;
let detector: handPoseDetection.HandDetector | null = null;

async function ensureTfReady(): Promise<void> {
  if (!tfReady) {
    tfReady = (async () => {
      await tf.setBackend('cpu');
      await tf.ready();
    })();
  }
  await tfReady;
}

export async function getMediaPipeHandDetector(): Promise<handPoseDetection.HandDetector> {
  await ensureTfReady();
  if (!detector) {
    detector = await withTimeout(
      handPoseDetection.createDetector(handPoseDetection.SupportedModels.MediaPipeHands, {
        runtime: 'tfjs',
        modelType: 'lite',
        maxHands: 1,
      }),
      DETECTOR_TIMEOUT_MS,
      'Hand model download',
    );
  }
  return detector;
}

export function resetMediaPipeHandDetector(): void {
  detector?.reset();
}

async function loadJpegBytes(uri: string): Promise<Uint8Array> {
  try {
    const res = await fetch(uri);
    if (res.ok) return new Uint8Array(await res.arrayBuffer());
  } catch {
    /* fall back */
  }

  if (uri.startsWith('file://') || uri.startsWith('content://')) {
    const base64 = await readAsStringAsync(uri, { encoding: EncodingType.Base64 });
    const binary = atob(base64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return bytes;
  }

  throw new Error(`Could not read image: ${uri}`);
}

function rgbaToTensor(rgba: Uint8Array, width: number, height: number): tf.Tensor3D {
  const rgb = new Uint8Array(width * height * 3);
  for (let i = 0; i < width * height; i++) {
    rgb[i * 3] = rgba[i * 4] ?? 0;
    rgb[i * 3 + 1] = rgba[i * 4 + 1] ?? 0;
    rgb[i * 3 + 2] = rgba[i * 4 + 2] ?? 0;
  }
  return tf.tensor3d(rgb, [height, width, 3]);
}

/** MediaPipe-normalized landmarks — matches scripts/extract_landmarks_npy.py. */
function toTrainingKeypoints(
  hand: handPoseDetection.Hand,
  width: number,
  height: number,
): HandKeypoint[] {
  const wristZ = hand.keypoints3D?.[0]?.z ?? 0;
  return hand.keypoints.map((kp, i) => {
    const z3 = hand.keypoints3D?.[i]?.z ?? wristZ;
    return {
      x: kp.x / width,
      y: kp.y / height,
      z: (z3 - wristZ) / Math.max(width, 1),
    };
  });
}

export type MediaPipeHandDetectResult = {
  keypoints?: HandKeypoint[];
  score: number;
  debug: string;
};

export async function detectHandsFromPhoto(
  uri: string,
  flipHorizontal = false,
): Promise<MediaPipeHandDetectResult> {
  const det = await getMediaPipeHandDetector();
  const bytes = await loadJpegBytes(uri);
  const { data, width, height } = jpeg.decode(bytes, { useTArray: true });
  const imageTensor = rgbaToTensor(data, width, height);

  try {
    const hands = await det.estimateHands(imageTensor, {
      flipHorizontal,
      staticImageMode: true,
    });

    if (hands.length === 0) {
      return { score: 0, debug: 'MediaPipe — no hand detected' };
    }

    const hand = hands[0]!;
    const keypoints = toTrainingKeypoints(hand, width, height);
    const score = Math.min(1, Math.max(0.2, hand.score));

    return {
      keypoints,
      score,
      debug: `MediaPipe hand (${Math.round(score * 100)}%)`,
    };
  } finally {
    imageTensor.dispose();
  }
}
