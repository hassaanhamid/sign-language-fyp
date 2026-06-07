/** Must match wlasl to npy.ipynb TARGET_CLASSES order (indices 0–9). */
export const SIGN_LABELS = [
  'book',
  'drink',
  'computer',
  'before',
  'chair',
  'go',
  'who',
  'son',
  'cool',
  'finish',
] as const;

export type SignLabel = (typeof SIGN_LABELS)[number];

export const SEQUENCE_LENGTH = 30;
export const FEATURES_PER_FRAME = 63;
export const CONFIDENCE_THRESHOLD = 0.55;
