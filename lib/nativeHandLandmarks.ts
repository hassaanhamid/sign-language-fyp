/**
 * Image prep for hand_landmark_lite.tflite — must match scripts/hand_preprocess.py.
 * Decodes JPEG, center-crops 85%, resizes to 224×224, normalizes to [-1, 1].
 */
import { EncodingType, readAsStringAsync } from 'expo-file-system/legacy';
import jpeg from 'jpeg-js';
import type { HandKeypoint } from '@/lib/keypoints';

export const HAND_INPUT_SIZE = 224;
const DECODE_MAX_SIDE = 256;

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

function downsampleRgbaNearest(
  rgba: Uint8Array,
  srcW: number,
  srcH: number,
  maxSide: number,
): { data: Uint8Array; width: number; height: number } {
  const longest = Math.max(srcW, srcH);
  if (longest <= maxSide) return { data: rgba, width: srcW, height: srcH };

  const scale = maxSide / longest;
  const dstW = Math.max(1, Math.round(srcW * scale));
  const dstH = Math.max(1, Math.round(srcH * scale));
  const data = new Uint8Array(dstW * dstH * 4);

  for (let y = 0; y < dstH; y++) {
    const sy = Math.min(srcH - 1, Math.floor((y / dstH) * srcH));
    for (let x = 0; x < dstW; x++) {
      const sx = Math.min(srcW - 1, Math.floor((x / dstW) * srcW));
      const si = (sy * srcW + sx) * 4;
      const di = (y * dstW + x) * 4;
      data[di] = rgba[si] ?? 0;
      data[di + 1] = rgba[si + 1] ?? 0;
      data[di + 2] = rgba[si + 2] ?? 0;
      data[di + 3] = rgba[si + 3] ?? 255;
    }
  }

  return { data, width: dstW, height: dstH };
}

/** Center square crop → 224×224 for hand_landmark_lite (fast on-device). */
function rgbaToHandInput(rgba: Uint8Array, srcW: number, srcH: number): Float32Array {
  const cropSide = Math.min(srcW, srcH) * 0.85;
  const originX = (srcW - cropSide) / 2;
  const originY = (srcH - cropSide) / 2;
  const out = HAND_INPUT_SIZE;
  const input = new Float32Array(out * out * 3);

  for (let dy = 0; dy < out; dy++) {
    for (let dx = 0; dx < out; dx++) {
      const sx = originX + (dx / Math.max(1, out - 1)) * cropSide;
      const sy = originY + (dy / Math.max(1, out - 1)) * cropSide;
      const x0 = Math.max(0, Math.min(srcW - 1, Math.floor(sx)));
      const y0 = Math.max(0, Math.min(srcH - 1, Math.floor(sy)));
      const x1 = Math.max(0, Math.min(srcW - 1, x0 + 1));
      const y1 = Math.max(0, Math.min(srcH - 1, y0 + 1));
      const fx = sx - Math.floor(sx);
      const fy = sy - Math.floor(sy);

      for (let c = 0; c < 3; c++) {
        const i00 = (y0 * srcW + x0) * 4 + c;
        const i10 = (y0 * srcW + x1) * 4 + c;
        const i01 = (y1 * srcW + x0) * 4 + c;
        const i11 = (y1 * srcW + x1) * 4 + c;
        const v =
          (rgba[i00] ?? 0) * (1 - fx) * (1 - fy) +
          (rgba[i10] ?? 0) * fx * (1 - fy) +
          (rgba[i01] ?? 0) * (1 - fx) * fy +
          (rgba[i11] ?? 0) * fx * fy;
        input[(dy * out + dx) * 3 + c] = v / 127.5 - 1;
      }
    }
  }

  return input;
}

export async function prepareHandInputFromPhoto(uri: string): Promise<Float32Array> {
  const bytes = await loadJpegBytes(uri);
  const { data, width, height } = jpeg.decode(bytes, { useTArray: true });
  const small = downsampleRgbaNearest(data, width, height, DECODE_MAX_SIDE);
  return rgbaToHandInput(small.data, small.width, small.height);
}

export function parseHandLandmarkOutput(output: ArrayLike<number>): HandKeypoint[] | undefined {
  if (output.length < 63) return undefined;

  const keypoints: HandKeypoint[] = [];
  let energy = 0;
  for (let i = 0; i < 21; i++) {
    const x = Number(output[i * 3] ?? 0);
    const y = Number(output[i * 3 + 1] ?? 0);
    const z = Number(output[i * 3 + 2] ?? 0);
    keypoints.push({ x, y, z });
    energy += Math.abs(x) + Math.abs(y);
  }

  if (energy < 0.05) return undefined;
  return keypoints;
}
