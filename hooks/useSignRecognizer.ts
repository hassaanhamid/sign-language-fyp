import { useTensorflowModel } from 'react-native-fast-tflite';
import { useCallback, useRef, useState } from 'react';
import {
  CONFIDENCE_THRESHOLD,
  FEATURES_PER_FRAME,
  SEQUENCE_LENGTH,
  SIGN_LABELS,
} from '@/constants/labels';
import {
  argmax,
  handKeypointsToVector,
  SequenceBuffer,
  sequenceToTensor,
} from '@/lib/keypoints';
import type { Keypoint } from '@tensorflow-models/hand-pose-detection';

// eslint-disable-next-line @typescript-eslint/no-require-imports
const MODEL = require('../assets/models/sign_model.tflite');

export type RecognitionState = {
  label: string;
  confidence: number;
  bufferProgress: number;
  status: 'loading' | 'ready' | 'no_hand' | 'error';
  error?: string;
};

export function useSignRecognizer() {
  const tfModel = useTensorflowModel(MODEL);
  const bufferRef = useRef(new SequenceBuffer(SEQUENCE_LENGTH, FEATURES_PER_FRAME));
  const lastStableRef = useRef('');
  const [state, setState] = useState<RecognitionState>({
    label: '',
    confidence: 0,
    bufferProgress: 0,
    status: 'loading',
  });

  const runInference = useCallback(
    (sequence: number[][]): { label: string; confidence: number } | null => {
      if (!tfModel.model) return null;
      try {
        const input = sequenceToTensor(sequence);
        const outputs = tfModel.model.run([input]);
        const probs = Array.from(outputs[0] as Float32Array);
        const { index, confidence } = argmax(probs);
        const label = SIGN_LABELS[index] ?? 'unknown';
        return { label, confidence };
      } catch (e) {
        console.warn('TFLite run failed', e);
        return null;
      }
    },
    [tfModel.model],
  );

  const onHandKeypoints = useCallback(
    (keypoints: Keypoint[] | undefined) => {
      if (!tfModel.model) {
        setState((s) => ({ ...s, status: 'loading' }));
        return;
      }

      const frame = handKeypointsToVector(keypoints);
      const hasHand = keypoints && keypoints.length > 0;
      const sequence = bufferRef.current.push(frame);
      const bufferProgress = bufferRef.current.fillRatio;

      if (!hasHand) {
        setState({
          label: lastStableRef.current,
          confidence: 0,
          bufferProgress,
          status: 'no_hand',
        });
        return;
      }

      if (!sequence) {
        setState({
          label: lastStableRef.current,
          confidence: 0,
          bufferProgress,
          status: 'ready',
        });
        return;
      }

      const result = runInference(sequence);
      if (!result) {
        setState({
          label: lastStableRef.current,
          confidence: 0,
          bufferProgress: 1,
          status: 'error',
          error: 'Model inference failed',
        });
        return;
      }

      let display = lastStableRef.current;
      if (result.confidence >= CONFIDENCE_THRESHOLD) {
        display = result.label;
        lastStableRef.current = result.label;
      }

      setState({
        label: display,
        confidence: result.confidence,
        bufferProgress: 1,
        status: 'ready',
      });
    },
    [runInference, tfModel.model],
  );

  const reset = useCallback(() => {
    bufferRef.current.reset();
    lastStableRef.current = '';
    setState({
      label: '',
      confidence: 0,
      bufferProgress: 0,
      status: tfModel.model ? 'ready' : 'loading',
    });
  }, [tfModel.model]);

  return {
    state,
    onHandKeypoints,
    reset,
    modelLoaded: !!tfModel.model,
  };
}
