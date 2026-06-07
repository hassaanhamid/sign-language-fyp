import { CameraView, useCameraPermissions } from 'expo-camera';
import React, { useEffect, useRef } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { useHandDetector } from '@/hooks/useHandDetector';
import { useSignRecognizer } from '@/hooks/useSignRecognizer';
import { useTheme } from './ThemeContext';

type Props = {
  active: boolean;
  facing: 'front' | 'back';
  onTranslation?: (text: string, confidence: number) => void;
};

/** ~2.5 fps landmark samples — avoids shutter flash from rapid still captures */
const FRAME_GAP_MS = 400;

export function SignCamera({ active, facing, onTranslation }: Props) {
  const { colors } = useTheme();
  const [permission, requestPermission] = useCameraPermissions();
  const cameraRef = useRef<CameraView>(null);
  const processingRef = useRef(false);
  const { ready: handsReady, error: handsError, loadingMsg, estimate } = useHandDetector();
  const { state, onHandKeypoints, modelLoaded, modelError } = useSignRecognizer();

  useEffect(() => {
    if (!active || !permission?.granted || !handsReady || !modelLoaded) {
      return;
    }

    let cancelled = false;

    const loop = async () => {
      while (!cancelled) {
        const cam = cameraRef.current;
        if (cam && !processingRef.current) {
          processingRef.current = true;
          try {
            const photo = await cam.takePictureAsync({
              quality: 0.15,
              skipProcessing: true,
              shutterSound: false,
              flash: 'off',
              animateShutter: false,
              exif: false,
            });
            if (photo?.uri) {
              const keypoints = await estimate(photo.uri);
              onHandKeypoints(keypoints);
            }
          } catch {
            /* preview warming up */
          } finally {
            processingRef.current = false;
          }
        }
        await new Promise((r) => setTimeout(r, FRAME_GAP_MS));
      }
    };

    loop();
    return () => {
      cancelled = true;
    };
  }, [
    active,
    permission?.granted,
    handsReady,
    modelLoaded,
    estimate,
    onHandKeypoints,
  ]);

  useEffect(() => {
    if (state.label && state.confidence >= 0.5) {
      onTranslation?.(state.label, state.confidence);
    }
  }, [state.label, state.confidence, onTranslation]);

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

  const aiReady = modelLoaded && handsReady;

  return (
    <View style={styles.container}>
      <CameraView
        ref={cameraRef}
        style={styles.camera}
        facing={facing}
        flash="off"
        animateShutter={false}
      />
      <View style={styles.overlay} pointerEvents="none">
        <View style={[styles.frame, { borderColor: colors.tint }]} />
        <Text style={styles.overlayText}>
          {!aiReady
            ? loadingMsg || 'Loading models…'
            : modelError
              ? modelError
              : state.status === 'no_hand'
                ? 'Show one hand in the box'
                : state.bufferProgress < 1
                  ? `Hold sign steady… ${Math.round(state.bufferProgress * 100)}%`
                  : state.label
                    ? `${state.label} (${Math.round(state.confidence * 100)}%)`
                    : 'Hold the sign ~1 second'}
        </Text>
        {handsError ? <Text style={styles.err}>{handsError}</Text> : null}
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
  overlayText: {
    color: '#fff',
    fontWeight: '700',
    fontSize: 14,
    backgroundColor: 'rgba(0,0,0,0.55)',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    marginBottom: 8,
    textAlign: 'center',
  },
  err: { color: '#ffb4b4', fontSize: 12, marginBottom: 8 },
});
