/**
 * Optional short descriptions for each sign (UI hints / demo copy).
 * Keys must be valid SignLabel values. Not used by the ML pipeline.
 */
import type { SignLabel } from './labels';

/** Optional one-handed motion cues. */
export const SIGN_HINTS: Partial<Record<SignLabel, string>> = {
  drink: 'C-shaped hand tips toward mouth',
  eat: 'Flat-O hand taps the lips',
  who: 'Index circles near the chin/lips',
  candy: 'Index twists on the cheek',
  deaf: 'Index points ear then mouth',
  fine: 'Thumb of open hand taps the chest',
  yes: 'Fist nods like a head',
  no: 'Index + middle tap thumb',
  mother: 'Thumb of open hand taps the chin',
  father: 'Thumb of open hand taps the forehead',
  hot: 'Claw hand twists away from mouth',
  water: 'W-hand taps the chin',
  where: 'Index finger shakes side to side',
  go: 'Index finger points forward',
};
