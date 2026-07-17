/**
 * Camera capture for Sign→Text.
 * Get ready countdown, then dense stills during Signing now… → landmarks → classifier.
 */
import { CameraView, useCameraPermissions } from 'expo-camera';

import React, { useEffect, useRef, useState } from 'react';

import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';

import { useNativeHandLandmarks } from '@/hooks/useNativeHandLandmarks';

import { useSignRecognizer } from '@/hooks/useSignRecognizer';

import { handKeypointsToVector } from '@/lib/keypoints';
import type { HandKeypoint } from '@/lib/keypoints';

import { delay, withTimeout } from '@/lib/withTimeout';

import { HandSkeleton } from './HandSkeleton';
import { useTheme } from './ThemeContext';



type Props = {

  facing: 'front' | 'back';

  recordNonce: number;

  onTranslation?: (text: string, confidence: number) => void;

};



const PHOTO_TIMEOUT_MS = 5000;
const HAND_TIMEOUT_MS = 4000;
const COUNTDOWN = 2;
const COUNTDOWN_MS = 600;
/** Keep short on phone — model resamples to 30; phone finetune matters more than 28 stills. */
const MOTION_SAMPLES = 10;
const SAMPLE_GAP_MS = 50;
const MIN_HAND_SCORE = 0.22;

function pickHandPictureSize(sizes: string[]): string | undefined {
  const targetArea = 480 * 360;
  let best: { label: string; diff: number } | undefined;

  for (const label of sizes) {
    const [w, h] = label.split('x').map(Number);
    if (!w || !h || w < 320 || w > 960) continue;
    const diff = Math.abs(w * h - targetArea);
    if (!best || diff < best.diff) best = { label, diff };
  }

  return best?.label;
}



export function SignCamera({ facing, recordNonce, onTranslation }: Props) {

  const { colors } = useTheme();

  const [permission, requestPermission] = useCameraPermissions();

  const cameraRef = useRef<CameraView>(null);

  const busyRef = useRef(false);

  const lastRecordNonceRef = useRef(0);

  const [cameraReady, setCameraReady] = useState(false);

  const [pictureSize, setPictureSize] = useState<string | undefined>();

  // Skeleton of the best-detected frame from the last recording (visual feedback only).
  const [bestKeypoints, setBestKeypoints] = useState<HandKeypoint[] | undefined>();



  const { ready: handReady, error: handError, loadingMsg: handLoading, detectFromPhoto, resetTracking } =
    useNativeHandLandmarks();

  const {

    state,

    setScanProgress,

    recognizeFromFrames,

    failScan,

    modelLoaded,

    modelError,

  } = useSignRecognizer();



  const facingRef = useRef(facing);

  facingRef.current = facing;



  useEffect(() => {

    setCameraReady(false);

    setPictureSize(undefined);

  }, [facing]);



  const onCameraReady = async () => {

    setCameraReady(true);

    try {

      const sizes = (await cameraRef.current?.getAvailablePictureSizesAsync()) ?? [];

      const small = pickHandPictureSize(sizes);

      if (small) setPictureSize(small);

    } catch {

      /* default */

    }

  };



  useEffect(() => {
    // Triggered when user taps "Record Sign" (recordNonce bumps from parent).
    if (recordNonce <= 0 || recordNonce <= lastRecordNonceRef.current || busyRef.current) return;

    if (!permission?.granted || !handReady || !modelLoaded || !cameraReady) return;

    lastRecordNonceRef.current = recordNonce;



    const cam = cameraRef.current;

    if (!cam) return;



    busyRef.current = true;

    let cancelled = false;



    (async () => {

      try {

        resetTracking();
        setBestKeypoints(undefined);

        // Brief ready beat — signing starts AFTER this (capture window next).
        for (let c = COUNTDOWN; c >= 1; c--) {

          if (cancelled) return;

          setScanProgress(`Get ready… ${c}`);

          await delay(COUNTDOWN_MS);

        }



        const motionFrames: number[][] = [];

        let bestScore = 0;

        let bestDebug = 'No hand in recording';

        let bestFrameKeypoints: HandKeypoint[] | undefined;

        // Dense stills across the recording window (~1.5–3 s depending on phone).
        for (let i = 0; i < MOTION_SAMPLES; i++) {
          if (cancelled) return;
          setScanProgress(`Signing now… ${i + 1}/${MOTION_SAMPLES}`);

          try {
            const photo = await withTimeout(
              cam.takePictureAsync({
                quality: 0.65,
                skipProcessing: false,
                shutterSound: false,
              }),
              PHOTO_TIMEOUT_MS,
              'Camera',
            );

            if (photo?.uri) {
              try {
                const hand = await withTimeout(
                  detectFromPhoto(photo.uri, facingRef.current === 'front'),
                  HAND_TIMEOUT_MS,
                  'Hand detection',
                );
                if (hand.keypoints?.length && hand.score >= MIN_HAND_SCORE) {
                  motionFrames.push(handKeypointsToVector(hand.keypoints));
                  // Live skeleton: update overlay on every detected frame during recording.
                  setBestKeypoints(hand.keypoints);
                  if (hand.score > bestScore) {
                    bestScore = hand.score;
                    bestDebug = hand.debug;
                    bestFrameKeypoints = hand.keypoints;
                  }
                }
              } catch {
                /* skip slow / failed hand frame */
              }
            }
          } catch {
            /* skip slow / failed capture */
          }

          if (i < MOTION_SAMPLES - 1) {
            await delay(SAMPLE_GAP_MS);
          }
        }



        if (bestFrameKeypoints) {
          setBestKeypoints(bestFrameKeypoints);
        }

        // Classifier picks best label from the motion sequence (see useSignRecognizer).
        await recognizeFromFrames(
          motionFrames,
          bestDebug,
          bestScore,
          false,
        );

      } catch (e) {

        failScan(e instanceof Error ? e.message : 'Recording failed');

      } finally {

        busyRef.current = false;

      }

    })();



    return () => {

      cancelled = true;

    };

  }, [

    recordNonce,

    permission?.granted,

    handReady,

    modelLoaded,

    cameraReady,

    setScanProgress,

    recognizeFromFrames,

    failScan,

    detectFromPhoto,
    resetTracking,
  ]);

  useEffect(() => {

    if (state.status === 'ready' && state.label) {

      onTranslation?.(state.label, state.confidence);

    }

  }, [state.status, state.label, state.confidence, onTranslation]);



  const modelsReady = handReady && modelLoaded;

  const overlayMain = !modelsReady

    ? handLoading || modelError || 'Loading models…'

    : !cameraReady

      ? 'Starting camera…'

      : state.status === 'scanning'

        ? state.scanHint ?? 'Working…'

        : state.status === 'ready' && state.label

          ? `${state.label} (${Math.round(state.confidence * 100)}%)`

          : state.status === 'uncertain'

            ? state.scanHint ?? 'Uncertain — try again'

          : state.status === 'no_hand'

            ? state.scanHint ?? 'No hand detected'

            : state.status === 'error'

              ? 'Something went wrong'

              : 'Ready — tap Record Sign';



  if (!permission) {

    return (

      <View style={styles.center}>

        <ActivityIndicator color={colors.tint} />

      </View>

    );

  }



  if (!permission.granted) {

    return (

      <View style={styles.center}>

        <Text style={[styles.msg, { color: colors.text }]}>

          Camera permission is required

        </Text>

        <Text style={[styles.link, { color: colors.tint }]} onPress={requestPermission}>

          Grant access

        </Text>

      </View>

    );

  }



  return (

    <View style={styles.container}>

      <CameraView

        ref={cameraRef}

        style={styles.camera}

        facing={facing}

        flash="off"

        animateShutter={false}

        pictureSize={pictureSize}

        onCameraReady={onCameraReady}

      />

      <View style={styles.overlay} pointerEvents="none">

        <View style={[styles.frame, { borderColor: colors.tint }]} />

        {bestKeypoints ? (
          <View style={styles.skeletonWrap} pointerEvents="none">
            <HandSkeleton
              keypoints={bestKeypoints}
              size={220}
              mirror={facing === 'front'}
            />
          </View>
        ) : null}

        <Text style={styles.overlayText}>{overlayMain}</Text>

        {state.handDebug ? (

          <Text style={styles.debug}>Hand: {state.handDebug}</Text>

        ) : modelsReady ? (

          <Text style={styles.debug}>
            Hand model {handReady ? '✓' : '…'} · Sign model {modelLoaded ? '✓' : '…'}
          </Text>

        ) : null}

        {state.scanHint && state.status !== 'scanning' ? (

          <Text style={styles.hint}>{state.scanHint}</Text>

        ) : null}

        {state.error ? <Text style={styles.err}>{state.error}</Text> : null}

        {handError ? <Text style={styles.err}>{handError}</Text> : null}

      </View>

    </View>

  );

}



const styles = StyleSheet.create({

  container: { flex: 1, borderRadius: 20, overflow: 'hidden', backgroundColor: '#000' },

  camera: { flex: 1 },

  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },

  msg: { textAlign: 'center', marginBottom: 12 },

  link: { fontWeight: '700', fontSize: 16 },

  overlay: {

    ...StyleSheet.absoluteFillObject,

    alignItems: 'center',

    justifyContent: 'space-between',

    padding: 16,

  },

  frame: {

    width: 220,

    height: 220,

    borderWidth: 2,

    borderRadius: 16,

    borderStyle: 'dashed',

    marginTop: 24,

    opacity: 0.85,

  },

  skeletonWrap: {
    position: 'absolute',
    top: 40,
    left: 0,
    right: 0,
    alignItems: 'center',
  },

  overlayText: {

    color: '#fff',

    fontWeight: '700',

    fontSize: 14,

    backgroundColor: 'rgba(0,0,0,0.55)',

    paddingHorizontal: 12,

    paddingVertical: 8,

    borderRadius: 8,

    marginBottom: 4,

    textAlign: 'center',

  },

  debug: {

    color: '#9fd89f',

    fontSize: 10,

    marginBottom: 6,

    textAlign: 'center',

    paddingHorizontal: 8,

  },

  hint: {

    color: 'rgba(255,255,255,0.75)',

    fontSize: 11,

    marginBottom: 8,

    textAlign: 'center',

    paddingHorizontal: 8,

  },

  err: { color: '#ffb4b4', fontSize: 12, marginBottom: 8, textAlign: 'center' },

});


