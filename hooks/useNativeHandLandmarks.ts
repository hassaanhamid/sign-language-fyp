/**
 * Hook — loads hand_landmark_lite.tflite and detects hand keypoints from a camera photo.
 * This is the on-device path used by SignCamera (not MediaPipe TF.js).
 */
import { useTensorflowModel } from 'react-native-fast-tflite';
import { useCallback, useMemo } from 'react';
import { parseHandLandmarkOutput, prepareHandInputFromPhoto } from '@/lib/nativeHandLandmarks';
import type { HandKeypoint } from '@/lib/keypoints';

// eslint-disable-next-line @typescript-eslint/no-require-imports
const HAND_MODEL = require('../assets/models/hand_landmark_lite.tflite');

export type NativeHandResult = {
  keypoints?: HandKeypoint[];
  score: number;
  debug: string;
};

function landmarkScore(keypoints: HandKeypoint[]): number {
  let minX = 1;
  let maxX = 0;
  let minY = 1;
  let maxY = 0;
  for (const kp of keypoints) {
    minX = Math.min(minX, kp.x);
    maxX = Math.max(maxX, kp.x);
    minY = Math.min(minY, kp.y);
    maxY = Math.max(maxY, kp.y);
  }
  return Math.min(1, Math.max(0.2, (maxX - minX) * (maxY - minY) * 4));
}

export function useNativeHandLandmarks() {
  const handPlugin = useTensorflowModel(HAND_MODEL);

  const ready = handPlugin.state === 'loaded';

  const loadingMsg = useMemo(() => {
    if (handPlugin.state === 'loading') return 'Loading hand model…';
    if (handPlugin.state === 'error') return 'Hand model missing — run .\\scripts\\setup.ps1';
    return '';
  }, [handPlugin.state]);

  const detectFromPhoto = useCallback(
    async (uri: string, _flipHorizontal = false): Promise<NativeHandResult> => {
      if (!handPlugin.model) {
        return { score: 0, debug: 'Hand model not loaded' };
      }

      const input = await prepareHandInputFromPhoto(uri);
      const outputs = await handPlugin.model.run([input]);
      const raw = outputs[0];
      if (!raw) {
        return { score: 0, debug: 'Hand model returned no output' };
      }

      const keypoints = parseHandLandmarkOutput(raw);
      if (!keypoints) {
        return { score: 0, debug: 'No hand in frame' };
      }

      const score = landmarkScore(keypoints);
      return {
        keypoints,
        score,
        debug: `Hand OK (${Math.round(score * 100)}%)`,
      };
    },
    [handPlugin.model],
  );

  const resetTracking = useCallback(() => {
    /* native TFLite — no session state */
  }, []);

  return {
    ready,
    error: handPlugin.state === 'error' ? handPlugin.error.message : undefined,
    loadingMsg,
    detectFromPhoto,
    resetTracking,
  };
}
