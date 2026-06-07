import '@/lib/setupTfjs';
import * as handPoseDetection from '@tensorflow-models/hand-pose-detection';
import '@tensorflow/tfjs-backend-cpu';
import * as tf from '@tensorflow/tfjs';
import jpeg from 'jpeg-js';
import { useEffect, useRef, useState } from 'react';

let detectorSingleton: handPoseDetection.HandDetector | null = null;
let tfReady = false;

async function ensureTf(): Promise<void> {
  if (tfReady) return;
  await tf.ready();
  await tf.setBackend('cpu');
  tfReady = true;
}

async function getDetector(): Promise<handPoseDetection.HandDetector> {
  if (detectorSingleton) return detectorSingleton;
  await ensureTf();
  const model = handPoseDetection.SupportedModels.MediaPipeHands;
  detectorSingleton = await handPoseDetection.createDetector(model, {
    runtime: 'tfjs',
    modelType: 'lite',
    maxHands: 1,
  });
  return detectorSingleton;
}

function decodeJpegToTensor(jpegBytes: Uint8Array): tf.Tensor3D {
  const { data, width, height } = jpeg.decode(jpegBytes, { useTArray: true });
  const rgb = new Uint8Array(height * width * 3);
  for (let i = 0; i < width * height; i++) {
    rgb[i * 3] = data[i * 4] ?? 0;
    rgb[i * 3 + 1] = data[i * 4 + 1] ?? 0;
    rgb[i * 3 + 2] = data[i * 4 + 2] ?? 0;
  }
  return tf.tensor3d(rgb, [height, width, 3]);
}

async function loadJpegBytes(uri: string): Promise<Uint8Array> {
  const res = await fetch(uri);
  if (!res.ok) {
    throw new Error(`Could not read camera frame (${res.status})`);
  }
  return new Uint8Array(await res.arrayBuffer());
}

/** Estimate hand from a camera snapshot URI (JPEG file). */
export async function estimateHandsFromUri(uri: string) {
  const detector = await getDetector();
  const raw = await loadJpegBytes(uri);
  const imageTensor = decodeJpegToTensor(raw);
  try {
    const hands = await detector.estimateHands(imageTensor, {
      flipHorizontal: true,
    });
    return hands[0]?.keypoints;
  } finally {
    imageTensor.dispose();
  }
}

export function useHandDetectorInit() {
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loadingMsg, setLoadingMsg] = useState('Starting hand model…');

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        setLoadingMsg('Downloading hand model (Wi‑Fi once)…');
        await getDetector();
        if (!cancelled) {
          setReady(true);
          setLoadingMsg('');
        }
      } catch (e) {
        if (!cancelled) {
          setError(e instanceof Error ? e.message : 'Hand detector failed');
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  return { ready, error, loadingMsg };
}

export function useHandDetector() {
  const init = useHandDetectorInit();
  const busy = useRef(false);

  const estimate = async (uri: string) => {
    if (!init.ready || busy.current) return undefined;
    busy.current = true;
    try {
      return await estimateHandsFromUri(uri);
    } catch (e) {
      console.warn('Hand estimate error', e);
      return undefined;
    } finally {
      busy.current = false;
    }
  };

  return { ...init, estimate };
}
