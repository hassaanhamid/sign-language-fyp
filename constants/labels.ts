/**
 * Sign vocabulary and model constants.
 * SIGN_LABELS order = classifier output indices 0–14. Must match scripts/wlasl_vocab.py.
 */
/** Must match scripts/wlasl_vocab.py TARGET_CLASSES order (indices 0–14). */
export const SIGN_LABELS = [
  'book',
  'drink',
  'computer',
  'before',
  'chair',
  'go',
  'clothes',
  'who',
  'candy',
  'cousin',
  'deaf',
  'fine',
  'help',
  'no',
  'yes',
] as const;

export type SignLabel = (typeof SIGN_LABELS)[number];

export const SEQUENCE_LENGTH = 30;
export const FEATURES_PER_FRAME = 63;
export const CONFIDENCE_THRESHOLD = 0.32;
/** Top class must beat second place by at least this much. */
export const MIN_CONFIDENCE_MARGIN = 0.04;
export const MIN_MOTION_FRAMES = 4;
