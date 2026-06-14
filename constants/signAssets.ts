/**
 * Text→Sign assets — GIF paths and sentence parsing.
 * lookupSignWord / parseSentence turn typed text into playable sign labels.
 */
import type { SignLabel } from './labels';
import { SIGN_LABELS } from './labels';

/** WLASL GIF clips for Text → Sign (15-class vocabulary). */
export const SIGN_MEDIA: Partial<Record<SignLabel, number>> = {
  book: require('../assets/signs/book.gif'),
  drink: require('../assets/signs/drink.gif'),
  computer: require('../assets/signs/computer.gif'),
  before: require('../assets/signs/before.gif'),
  chair: require('../assets/signs/chair.gif'),
  go: require('../assets/signs/go.gif'),
  clothes: require('../assets/signs/clothes.gif'),
  who: require('../assets/signs/who.gif'),
  candy: require('../assets/signs/candy.gif'),
  cousin: require('../assets/signs/cousin.gif'),
  deaf: require('../assets/signs/deaf.gif'),
  fine: require('../assets/signs/fine.gif'),
  help: require('../assets/signs/help.gif'),
  no: require('../assets/signs/no.gif'),
  yes: require('../assets/signs/yes.gif'),
};

export function normalizeWord(raw: string): string {
  return raw.trim().toLowerCase().replace(/[^a-z]/g, '');
}

export function lookupSignWord(raw: string): SignLabel | undefined {
  const w = normalizeWord(raw);
  return SIGN_LABELS.includes(w as SignLabel) ? (w as SignLabel) : undefined;
}

export function parseSentence(text: string): SignLabel[] {
  return text
    .trim()
    .toLowerCase()
    .split(/\s+/)
    .map((t) => lookupSignWord(t))
    .filter((w): w is SignLabel => w !== undefined);
}
