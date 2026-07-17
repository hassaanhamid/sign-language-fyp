/**
 * Post-capture hand skeleton overlay — draws the 21 MediaPipe joints (dots)
 * and bones (lines) detected in the best recorded frame.
 * Pure React Native Views (no SVG dependency). Visual feedback only — does not
 * affect recognition, accuracy, or capture speed.
 */
import React from 'react';
import { StyleSheet, View } from 'react-native';
import type { HandKeypoint } from '@/lib/keypoints';

// Standard MediaPipe hand topology (21 landmarks).
const HAND_CONNECTIONS: [number, number][] = [
  [0, 1], [1, 2], [2, 3], [3, 4], // thumb
  [0, 5], [5, 6], [6, 7], [7, 8], // index
  [5, 9], [9, 10], [10, 11], [11, 12], // middle
  [9, 13], [13, 14], [14, 15], [15, 16], // ring
  [13, 17], [17, 18], [18, 19], [19, 20], // pinky
  [0, 17], // palm base
];

type Props = {
  keypoints: HandKeypoint[];
  size: number;
  mirror?: boolean;
  dotColor?: string;
  lineColor?: string;
};

type Pt = { x: number; y: number };

function fitToBox(keypoints: HandKeypoint[], size: number, mirror: boolean): Pt[] {
  const pad = size * 0.12;
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  for (const k of keypoints) {
    minX = Math.min(minX, k.x);
    maxX = Math.max(maxX, k.x);
    minY = Math.min(minY, k.y);
    maxY = Math.max(maxY, k.y);
  }
  const w = Math.max(1e-3, maxX - minX);
  const h = Math.max(1e-3, maxY - minY);
  const scale = (size - 2 * pad) / Math.max(w, h);
  const offX = (size - w * scale) / 2;
  const offY = (size - h * scale) / 2;

  return keypoints.map((k) => {
    let px = offX + (k.x - minX) * scale;
    const py = offY + (k.y - minY) * scale;
    if (mirror) px = size - px;
    return { x: px, y: py };
  });
}

export function HandSkeleton({
  keypoints,
  size,
  mirror = false,
  dotColor = '#37FF8B',
  lineColor = 'rgba(255,255,255,0.85)',
}: Props) {
  if (!keypoints || keypoints.length < 21) return null;

  const pts = fitToBox(keypoints, size, mirror);
  const thickness = Math.max(2, size * 0.012);
  const dotSize = Math.max(5, size * 0.03);

  return (
    <View style={[styles.canvas, { width: size, height: size }]} pointerEvents="none">
      {HAND_CONNECTIONS.map(([a, b], i) => {
        const p1 = pts[a];
        const p2 = pts[b];
        if (!p1 || !p2) return null;
        const dx = p2.x - p1.x;
        const dy = p2.y - p1.y;
        const length = Math.hypot(dx, dy);
        const angle = (Math.atan2(dy, dx) * 180) / Math.PI;
        return (
          <View
            key={`l${i}`}
            style={{
              position: 'absolute',
              left: (p1.x + p2.x) / 2 - length / 2,
              top: (p1.y + p2.y) / 2 - thickness / 2,
              width: length,
              height: thickness,
              borderRadius: thickness / 2,
              backgroundColor: lineColor,
              transform: [{ rotate: `${angle}deg` }],
            }}
          />
        );
      })}
      {pts.map((p, i) => (
        <View
          key={`d${i}`}
          style={{
            position: 'absolute',
            left: p.x - dotSize / 2,
            top: p.y - dotSize / 2,
            width: dotSize,
            height: dotSize,
            borderRadius: dotSize / 2,
            backgroundColor: i === 0 ? '#FFD23F' : dotColor,
          }}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  canvas: { position: 'relative' },
});
