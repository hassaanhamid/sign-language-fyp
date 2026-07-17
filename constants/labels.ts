/**
 * Sign vocabulary and model constants.
 * AUTO-SYNCED from scripts/wlasl_vocab.py — run: python scripts/sync_labels_from_vocab.py
 *
 * ONE-HANDED MODE: single-hand signs only (matches on-device hand model).
 */
export const SIGN_LABELS = [
  'drink',
  'go',
  'before',
  'who',
  'candy',
  'cousin',
  'deaf',
  'fine',
  'no',
  'yes',
  'help',
  'thin',
  'walk',
  'year',
  'woman',
  'mother',
  'black',
  'orange',
  'hot',
  'cool',
  'like',
  'what',
  'all',
  'many',
  'now',
  'finish',
  'hearing',
  'man',
  'white',
  'blue',
  'dog',
  'kiss',
  'later',
  'can',
  'hat',
  'language',
  'shirt',
  'study',
  'tall',
  'bed',
  'fish',
  'graduate',
  'eat',
  'bird',
  'apple',
  'forget',
  'want',
  'pink',
  'yellow',
  'water',
  'how',
  'need',
  'wait',
  'tell',
  'brown',
  'purple',
  'same',
  'red',
  'green',
  'cat',
  'why',
  'read',
  'write',
  'sick',
  'brother',
  'show',
  'different',
  'know',
  'bad',
  'good',
  'name',
  'tired',
  'happy',
  'friend',
  'old',
  'leave',
  'again',
  'boy',
  'girl',
  'where',
] as const;

export type SignLabel = (typeof SIGN_LABELS)[number];

export const SEQUENCE_LENGTH = 30;
export const FEATURES_PER_FRAME = 63;
/**
 * 80-way softmax peaks are lower than small-vocab models.
 * Accept near 1/N + margin; raise after phone finetune if false positives rise.
 */
export const CONFIDENCE_THRESHOLD = 0.12;
export const MIN_CONFIDENCE_MARGIN = 0.03;
export const MIN_MOTION_FRAMES = 4;
