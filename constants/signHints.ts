/**
 * Optional short descriptions for each sign (UI hints / demo copy).
 * Not used by the ML pipeline.
 */
import type { SignLabel } from './labels';

/** Optional motion cues for demo fallback text. */
export const SIGN_HINTS: Partial<Record<SignLabel, string>> = {
  book: 'Hands open like opening a book',
  drink: 'C-shaped hand to mouth',
  computer: 'Type on keyboard with both hands',
  before: 'Point forward, then back in time',
  chair: 'Outline chair seat and back',
  go: 'Point or wave forward',
  who: 'Circle index finger near cheek',
  cool: 'Fingers brush up from arm',
  finish: 'Wrist twist with flat hands',
};
