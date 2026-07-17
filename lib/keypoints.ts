/**
 * Hand landmark math — shared by app and Python training scripts.
 * Converts 21 joints → 63-dim vector, normalizes (wrist-relative), builds 30-frame sequences.
 * Must match scripts/landmark_utils.py.
 */

/** 21 hand joints — same layout as MediaPipe / training X_data.npy */
export type HandKeypoint = { x: number; y: number; z?: number };

const HAND_DIM = 21 * 3;



export function handKeypointsToVector(keypoints: HandKeypoint[] | undefined): number[] {

  if (!keypoints?.length) {

    return Array(HAND_DIM).fill(0);

  }

  const out: number[] = [];

  for (let i = 0; i < 21; i++) {

    const kp = keypoints[i];

    out.push(kp?.x ?? 0, kp?.y ?? 0, kp?.z ?? 0);

  }

  return out;

}



/** Wrist-relative + palm-scaled — matches scripts/landmark_utils.py */

export function normalizeHandVector(vec: number[]): number[] {

  const pts: number[] = [];

  for (let i = 0; i < 21; i++) {

    pts.push(vec[i * 3] ?? 0, vec[i * 3 + 1] ?? 0, vec[i * 3 + 2] ?? 0);

  }

  const wx = pts[0];

  const wy = pts[1];

  const wz = pts[2];

  for (let i = 0; i < 21; i++) {

    pts[i * 3] -= wx;

    pts[i * 3 + 1] -= wy;

    pts[i * 3 + 2] -= wz;

  }

  const mx = pts[9 * 3] ?? 0;

  const my = pts[9 * 3 + 1] ?? 0;

  const mz = pts[9 * 3 + 2] ?? 0;

  let scale = Math.hypot(mx, my, mz);

  if (scale < 1e-4) {

    const ix = pts[5 * 3] ?? 0;

    const iy = pts[5 * 3 + 1] ?? 0;

    const iz = pts[5 * 3 + 2] ?? 0;

    scale = Math.hypot(ix, iy, iz) || 1;

  }

  return pts.map((v) => v / scale);

}



/** Horizontal flip in wrist-relative space: x → −x (NOT 1−x). */
export function mirrorHandVector(vec: number[]): number[] {

  const out = vec.slice();

  for (let i = 0; i < 21; i++) {

    out[i * 3] = -(out[i * 3] ?? 0);

  }

  return out;

}



export function normalizeHandKeypoints(keypoints: HandKeypoint[]): number[] {

  return normalizeHandVector(handKeypointsToVector(keypoints));

}



export function argmax(probs: number[]): { index: number; confidence: number } {
  let index = 0;
  let confidence = probs[0] ?? 0;

  for (let i = 1; i < probs.length; i++) {
    const v = probs[i] ?? 0;
    if (v > confidence) {
      confidence = v;
      index = i;
    }
  }

  return { index, confidence };
}

export function argmaxWithMargin(probs: number[]): {
  index: number;
  confidence: number;
  margin: number;
} {
  let first = 0;
  let second = 0;
  let index = 0;

  for (let i = 0; i < probs.length; i++) {
    const v = probs[i] ?? 0;
    if (v > first) {
      second = first;
      first = v;
      index = i;
    } else if (v > second) {
      second = v;
    }
  }

  return { index, confidence: first, margin: first - second };
}



export function sequenceToTensor(sequence: number[][]): Float32Array {

  const flat = new Float32Array(sequence.length * sequence[0].length);

  let o = 0;

  for (const frame of sequence) {

    for (const v of frame) {

      flat[o++] = v;

    }

  }

  return flat;

}



/** Stretch N frames → target length for the Conv1D sign classifier. */

export function resampleToLength(frames: number[][], length: number): number[][] {

  if (frames.length === 0) return [];

  if (frames.length === 1) {

    return Array.from({ length }, () => frames[0].slice());

  }

  const out: number[][] = [];

  for (let i = 0; i < length; i++) {

    const t = length === 1 ? 0 : i / (length - 1);

    const srcIdx = t * (frames.length - 1);

    const lo = Math.floor(srcIdx);

    const hi = Math.min(frames.length - 1, lo + 1);

    const frac = srcIdx - lo;

    const a = frames[lo];

    const b = frames[hi];

    out.push(a.map((v, j) => v + (b[j] - v) * frac));

  }

  return out;

}



/** Drop empty frames, normalize each, resample to model length. */

export function buildSignSequence(

  rawFrames: number[][],

  length: number,

  mirrorX = false,

): number[][] {

  const valid = rawFrames.filter((f) => f.some((v) => Math.abs(v) > 1e-4));

  if (valid.length === 0) return [];

  const normed = valid.map((f) => {

    const n = normalizeHandVector(f);

    return mirrorX ? mirrorHandVector(n) : n;

  });

  return resampleToLength(normed, length);

}


