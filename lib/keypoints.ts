import type { Keypoint } from '@tensorflow-models/hand-pose-detection';

const HAND_DIM = 21 * 3;

/** Same as wlasl to npy.ipynb — single hand, 21×(x,y,z). */
export function handKeypointsToVector(
  keypoints: Keypoint[] | undefined,
): number[] {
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

export class SequenceBuffer {
  private frames: number[][] = [];

  constructor(
    private readonly length: number,
    private readonly featureSize: number,
  ) {}

  push(frame: number[]): number[][] | null {
    if (frame.length !== this.featureSize) {
      return null;
    }
    this.frames.push(frame);
    if (this.frames.length > this.length) {
      this.frames = this.frames.slice(-this.length);
    }
    if (this.frames.length < this.length) {
      return null;
    }
    return this.frames.map((f) => [...f]);
  }

  reset(): void {
    this.frames = [];
  }

  get fillRatio(): number {
    return this.frames.length / this.length;
  }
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

/** Flatten [30, 63] → Float32Array for TFLite */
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
