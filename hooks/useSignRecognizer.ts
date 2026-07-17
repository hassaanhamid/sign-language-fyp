/**
 * Hook — loads sign_model.tflite and classifies a 30×63 landmark sequence.
 * Collects frames in SignCamera, applies confidence/margin thresholds, returns a gloss label.
 */
import { useTensorflowModel } from 'react-native-fast-tflite';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  CONFIDENCE_THRESHOLD,
  MIN_CONFIDENCE_MARGIN,
  MIN_MOTION_FRAMES,
  SEQUENCE_LENGTH,
  SIGN_LABELS,
} from '@/constants/labels';
import {
  argmaxWithMargin,
  buildSignSequence,
  sequenceToTensor,
} from '@/lib/keypoints';
import { Asset } from 'expo-asset';

// eslint-disable-next-line @typescript-eslint/no-require-imports
const MODEL = require('../assets/models/sign_model.tflite');

const MIN_MODEL_BYTES = 20_000;

export type RecognitionState = {
  label: string;
  confidence: number;
  status: 'loading' | 'idle' | 'scanning' | 'no_hand' | 'uncertain' | 'ready' | 'error';
  scanHint?: string;
  handDebug?: string;
  error?: string;
};

async function runClassifier(
  model: NonNullable<ReturnType<typeof useTensorflowModel>['model']>,
  sequence: number[][],
): Promise<number[]> {
  const outputs = await model.run([sequenceToTensor(sequence)]);
  return Array.from(outputs[0] as Float32Array);
}

/** Try normal + mirrored sequence; keep the sharper prediction. */
async function classifyBestMirror(
  model: NonNullable<ReturnType<typeof useTensorflowModel>['model']>,
  rawFrames: number[][],
  mirrorX: boolean,
): Promise<number[]> {
  const variants = [
    buildSignSequence(rawFrames, SEQUENCE_LENGTH, mirrorX),
    buildSignSequence(rawFrames, SEQUENCE_LENGTH, !mirrorX),
  ].filter((s) => s.length > 0);

  if (variants.length === 0) return [];

  let bestProbs = await runClassifier(model, variants[0]!);
  let bestScore =
    argmaxWithMargin(bestProbs).confidence + argmaxWithMargin(bestProbs).margin * 0.5;

  for (let i = 1; i < variants.length; i++) {
    const probs = await runClassifier(model, variants[i]!);
    const { confidence, margin } = argmaxWithMargin(probs);
    const score = confidence + margin * 0.5;
    if (score > bestScore) {
      bestScore = score;
      bestProbs = probs;
    }
  }

  return bestProbs;
}

export function useSignRecognizer() {
  const tfModel = useTensorflowModel(MODEL);
  const lastStableRef = useRef('');
  const [modelError, setModelError] = useState<string | null>(null);
  const [state, setState] = useState<RecognitionState>({
    label: '',
    confidence: 0,
    status: 'loading',
  });

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const asset = Asset.fromModule(MODEL);
        await asset.downloadAsync();
        const len = asset.localUri
          ? (await (await fetch(asset.localUri)).arrayBuffer()).byteLength
          : 0;
        if (!cancelled && len > 0 && len < MIN_MODEL_BYTES) {
          setModelError(
            'Sign model invalid — run: python scripts\\export_landmarks_tflite.py then .\\scripts\\setup.ps1',
          );
        }
      } catch {
        /* ignore */
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (tfModel.model && !modelError) {
      setState((s) =>
        s.status === 'loading'
          ? {
              ...s,
              status: 'idle',
              scanHint: 'Tap Record Sign — after Get ready, perform the full sign during Signing now…',
            }
          : s,
      );
    }
  }, [tfModel.model, modelError]);

  const setScanProgress = useCallback((message: string) => {
    setState((s) => ({ ...s, status: 'scanning', scanHint: message }));
  }, []);

  const recognizeFromFrames = useCallback(
    async (
      rawFrames: number[][],
      handDebug: string,
      handScore = 0,
      mirrorX = false,
    ) => {
      if (!tfModel.model) {
        setState((s) => ({ ...s, status: 'loading' }));
        return;
      }

      const validCount = rawFrames.filter((f) => f.some((v) => Math.abs(v) > 1e-4)).length;
      if (validCount < MIN_MOTION_FRAMES) {
        setState({
          label: lastStableRef.current,
          confidence: 0,
          status: 'no_hand',
          handDebug,
          scanHint:
            validCount > 0
              ? `Only ${validCount} hand frames — keep one hand in the box for the full recording`
              : handScore > 0
                ? 'Hand weak — move closer, plain background, one hand in box'
                : 'No hand detected — perform sign during the recording window',
        });
        return;
      }

      setScanProgress('Classifying sign…');

      try {
        // Try normal + mirrored sequence; require confidence + margin thresholds.
        const probs = await classifyBestMirror(tfModel.model, rawFrames, mirrorX);

        if (probs.length !== SIGN_LABELS.length) {
          setModelError(
            `Model has ${probs.length} classes but app expects ${SIGN_LABELS.length}. ` +
              'Retrain (export_landmarks_tflite.py), run setup.ps1, rebuild APK.',
          );
          return;
        }

        const { index, confidence, margin } = argmaxWithMargin(probs);
        const bestLabel = SIGN_LABELS[index] ?? 'unknown';
        const confident =
          confidence >= CONFIDENCE_THRESHOLD && margin >= MIN_CONFIDENCE_MARGIN;

        if (confident) {
          lastStableRef.current = bestLabel;
        }

        setState({
          // Always surface top guess so live testing is honest about what the model thinks.
          label: bestLabel,
          confidence,
          status: confident ? 'ready' : 'uncertain',
          handDebug: `${handDebug} · ${validCount} motion frames · margin ${margin.toFixed(2)}`,
          scanHint: confident
            ? undefined
            : `Best guess: ${bestLabel} (${Math.round(confidence * 100)}%, margin ${Math.round(margin * 100)}) — try again slower`,
        });
      } catch (e) {
        console.warn('Sign model failed', e);
        setState({
          label: lastStableRef.current,
          confidence: 0,
          status: 'error',
          error: 'Sign classifier failed',
          handDebug,
        });
      }
    },
    [tfModel.model, setScanProgress],
  );

  const failScan = useCallback((message: string) => {
    setState({
      label: lastStableRef.current,
      confidence: 0,
      status: 'error',
      error: message,
      scanHint: 'Tap Record Sign to try again',
    });
  }, []);

  return {
    state,
    setScanProgress,
    recognizeFromFrames,
    failScan,
    modelLoaded: !!tfModel.model && !modelError,
    modelError,
  };
}
