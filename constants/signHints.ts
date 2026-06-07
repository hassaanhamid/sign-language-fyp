import type { SignLabel } from './labels';

/** Short motion cue until GIF/MP4 assets are added under assets/signs/. */
export const SIGN_HINTS: Record<SignLabel, string> = {
  book: 'Hands open like opening a book',
  drink: 'C-shaped hand to mouth',
  computer: 'Type on keyboard with both hands',
  before: 'Point forward, then back in time',
  chair: 'Outline chair seat and back',
  go: 'Point or wave forward',
  who: 'Circle index finger near cheek',
  son: 'Tap chin then move forward',
  cool: 'Fingers brush up from arm',
  finish: 'Wrist twist with flat hands',
};
