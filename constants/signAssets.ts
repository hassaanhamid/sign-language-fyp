/**
 * Text→Sign assets — GIF paths and sentence parsing.
 * AUTO: scripts/extract_wlasl_gifs.py (WLASL dataset only — not phone_finetune).
 */
import type { SignLabel } from './labels';
import { SIGN_LABELS } from './labels';

/** WLASL GIF clips under assets/signs/*.gif */
export const SIGN_MEDIA: Partial<Record<SignLabel, number>> = {
  drink: require('../assets/signs/drink.gif'),
  go: require('../assets/signs/go.gif'),
  before: require('../assets/signs/before.gif'),
  who: require('../assets/signs/who.gif'),
  candy: require('../assets/signs/candy.gif'),
  cousin: require('../assets/signs/cousin.gif'),
  deaf: require('../assets/signs/deaf.gif'),
  fine: require('../assets/signs/fine.gif'),
  no: require('../assets/signs/no.gif'),
  yes: require('../assets/signs/yes.gif'),
  help: require('../assets/signs/help.gif'),
  thin: require('../assets/signs/thin.gif'),
  walk: require('../assets/signs/walk.gif'),
  year: require('../assets/signs/year.gif'),
  woman: require('../assets/signs/woman.gif'),
  mother: require('../assets/signs/mother.gif'),
  black: require('../assets/signs/black.gif'),
  orange: require('../assets/signs/orange.gif'),
  hot: require('../assets/signs/hot.gif'),
  cool: require('../assets/signs/cool.gif'),
  like: require('../assets/signs/like.gif'),
  what: require('../assets/signs/what.gif'),
  all: require('../assets/signs/all.gif'),
  many: require('../assets/signs/many.gif'),
  now: require('../assets/signs/now.gif'),
  finish: require('../assets/signs/finish.gif'),
  hearing: require('../assets/signs/hearing.gif'),
  man: require('../assets/signs/man.gif'),
  white: require('../assets/signs/white.gif'),
  blue: require('../assets/signs/blue.gif'),
  dog: require('../assets/signs/dog.gif'),
  kiss: require('../assets/signs/kiss.gif'),
  later: require('../assets/signs/later.gif'),
  can: require('../assets/signs/can.gif'),
  hat: require('../assets/signs/hat.gif'),
  language: require('../assets/signs/language.gif'),
  shirt: require('../assets/signs/shirt.gif'),
  study: require('../assets/signs/study.gif'),
  tall: require('../assets/signs/tall.gif'),
  bed: require('../assets/signs/bed.gif'),
  fish: require('../assets/signs/fish.gif'),
  graduate: require('../assets/signs/graduate.gif'),
  eat: require('../assets/signs/eat.gif'),
  bird: require('../assets/signs/bird.gif'),
  apple: require('../assets/signs/apple.gif'),
  forget: require('../assets/signs/forget.gif'),
  want: require('../assets/signs/want.gif'),
  pink: require('../assets/signs/pink.gif'),
  yellow: require('../assets/signs/yellow.gif'),
  water: require('../assets/signs/water.gif'),
  how: require('../assets/signs/how.gif'),
  need: require('../assets/signs/need.gif'),
  wait: require('../assets/signs/wait.gif'),
  tell: require('../assets/signs/tell.gif'),
  brown: require('../assets/signs/brown.gif'),
  purple: require('../assets/signs/purple.gif'),
  same: require('../assets/signs/same.gif'),
  red: require('../assets/signs/red.gif'),
  green: require('../assets/signs/green.gif'),
  cat: require('../assets/signs/cat.gif'),
  why: require('../assets/signs/why.gif'),
  read: require('../assets/signs/read.gif'),
  write: require('../assets/signs/write.gif'),
  sick: require('../assets/signs/sick.gif'),
  brother: require('../assets/signs/brother.gif'),
  show: require('../assets/signs/show.gif'),
  different: require('../assets/signs/different.gif'),
  know: require('../assets/signs/know.gif'),
  bad: require('../assets/signs/bad.gif'),
  good: require('../assets/signs/good.gif'),
  name: require('../assets/signs/name.gif'),
  tired: require('../assets/signs/tired.gif'),
  happy: require('../assets/signs/happy.gif'),
  friend: require('../assets/signs/friend.gif'),
  old: require('../assets/signs/old.gif'),
  leave: require('../assets/signs/leave.gif'),
  again: require('../assets/signs/again.gif'),
  boy: require('../assets/signs/boy.gif'),
  girl: require('../assets/signs/girl.gif'),
  where: require('../assets/signs/where.gif'),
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
