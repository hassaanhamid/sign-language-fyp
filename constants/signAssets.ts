import type { SignLabel } from './labels';
import { SIGN_LABELS } from './labels';

export const SIGN_MEDIA: Partial<
  Record<SignLabel, ReturnType<typeof require>>
> = {};

export function normalizeWord(raw: string): string {
  return raw.trim().toLowerCase().replace(/[^a-z]/g, '');
}

export function lookupSignWord(text: string): SignLabel | null {
  const word = normalizeWord(text);
  return (SIGN_LABELS as readonly string[]).includes(word)
    ? (word as SignLabel)
    : null;
}

export function parseSentence(text: string): SignLabel[] {
  return text
    .split(/\s+/)
    .map((w) => lookupSignWord(w))
    .filter((w): w is SignLabel => w !== null);
}
