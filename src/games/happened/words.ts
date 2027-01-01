// What Did That Happen? says: on the turned card, at the end of a round, and to a friend. And how large a card's words
// can be and still fit on it.
// Plain TypeScript, like rules.ts. Every Bible fact in LINES was read in the King James text before it was written.

import { type Level, LEVEL_NAMES, levelWord } from '../level';
import type { FactItem } from '../types';
import { levelOf, missedIn, missesLeft, ROUND, scoreOf, type Round } from './rules';

/** The two answers, and what the turned card says about each. */
export const YES = 'It happened';
export const NO = 'Tall tale';

/** What each level means in this game. */
export const SAYS: Readonly<Record<Level, string>> = {
  easy: 'Well known ones, and you may look them up.',
  medium: 'Ten cards, some well known and some sly.',
  hard: 'The sly ones, until three have fooled you.',
};
const LEFT = ['no misses left', 'one miss left', 'two misses left', 'three misses left'];
/** At the foot of a card's front: which one it is. At Hard there is no end to count toward, only what you can spare. */
export const whichOne = (round: Round, i: number): string =>
  levelOf(round) === 'hard' ? `Card ${i + 1}, ${LEFT[Math.max(0, missesLeft(round))]}` : `${i + 1} of ${round.cards.length}`;

const RIGHT_WORDS = ['You’re right.', 'You knew it.', 'Right you are.'];
const WRONG_WORDS = ['It fooled you.', 'That one got you.', 'Not this time.'];
/**
 * The first words on the turned card. Three ways to say each, so that ten cards do not all sound the same, and a word of
 * its own for three and for five right in a row (`row` counts this one too). Nothing is said when a run ends. `third`: it is
 * the one that ends a round at Hard, and says so.
 */
export function verdict(right: boolean, i: number, row: number, third = false): { head: string; more?: string } {
  if (!right && third) return { head: 'That makes three.' };
  if (right && row === 3) return { head: 'Three in a row.' };
  if (right && row === 5) return { head: 'Five in a row.', more: 'Are you a prophet?' };
  return { head: (right ? RIGHT_WORDS : WRONG_WORDS)[i % 3] };
}
/** All of the turned card, for a screen reader. It always says outright whether the answer was right. */
export function toldWords(card: FactItem, right: boolean, i: number, row: number, third = false): string {
  const { head, more } = verdict(right, i, row, third);
  const usual = right ? RIGHT_WORDS : WRONG_WORDS;
  const plain = usual.includes(head) ? head : `${usual[0]} ${head}`;
  return [plain, more, card.yes ? 'It happened.' : 'It’s a tall tale.', card.why, `${card.ref}.`].filter(Boolean).join(' ');
}

/* ------------------------------ the end of a round ------------------------------ */

/** One for each score from 0 to 10. The joke is never on the player. */
export const LINES: readonly string[] = [
  'Not one. That’s as hard to do as all ten. Next time, just say the opposite of what you think.',
  'One. Our sheep got five by sitting on the phone. She’s telling everybody.',
  // Mark 12:42-43
  'Two, like the widow’s two small coins. Hers were worth more than all the rest.',
  // Jonah 1:17
  'Three. Jonah had three whole days inside a fish to think things over. You had about a minute.',
  // Mark 2:3-4
  'Four. That’s how many people it took to get a man in through a roof, and that went very well.',
  // John 6:9-13
  'Five. Five loaves and two fish fed a whole crowd, so five will do nicely.',
  // John 2:6-10
  'Six. Six stone jars of water once saved a wedding. Six is plenty.',
  // Joshua 6:15-20
  'Seven. Jericho’s walls came down on the seventh day, the seventh time around. Good number.',
  // 1 Peter 3:20
  'Eight, the same as the number of people on the ark. Go ahead and pick a bunk.',
  'Nine. One got away. Go on, show us how big it was.',
  'All ten. Be honest. Were you there?',
];

/** At Hard: how far somebody got before the third one fooled them, from this many on. */
const FAR: readonly (readonly [number, string])[] = [
  // 1 Kings 10:1
  [25, 'The queen of Sheba tried Solomon with hard questions. She could have come to you.'],
  [15, 'You have read the parts that most people skip.'],
  [10, 'Somebody here reads the small print.'],
  [5, 'A fine walk through some very odd corners.'],
  [1, 'They are a sly bunch. But now you know three of their tricks.'],
  [0, 'Three in a row got you. In their defense, they are the sly ones.'],
];

/** The score in large letters. */
export const scoreWords = (round: Round): string => (levelOf(round) === 'hard' ? `${scoreOf(round)} right` : `${scoreOf(round)} of ${round.cards.length}`);
/** The sentence under it, for a round at any level. */
export function roundLine(round: Round): string {
  if (levelOf(round) !== 'hard') return endLine(scoreOf(round), round.cards.length);
  if (missesLeft(round) > 0) return 'That was every sly card we have. Were you there?';
  return FAR.find(([from]) => scoreOf(round) >= from)?.[1] ?? '';
}

/** The sentence under the score. A round cut short by a tiny pool gets one that does not count. */
export function endLine(score: number, of: number): string {
  if (of === ROUND) return LINES[score] ?? '';
  return score === of ? 'Every one of them. Be honest. Were you there?' : score === 0 ? 'Not one. They were sneaky today.' : 'Some of them got you. They get everybody.';
}

/** How the score sits beside the best one before it at the same level. */
export function bestLine(score: number, before: number | null | undefined, level: Level = 'medium'): string {
  const at = level === 'medium' ? '' : ` at ${LEVEL_NAMES[level]}`;
  if (before == null) return `That’s the score to beat${at}.`;
  if (score > before) return `Your best yet${at}. It was ${before} before.`;
  return score === before ? `That ties your best${at}.` : `Your best so far${at} is ${before}.`;
}

/* ------------------------------ telling a friend ------------------------------ */

/**
 * Who did the fooling, the funniest first. Only creatures and everyday things: never a person, and nothing holy. It is
 * said whichever way the card went, so it does not tell which answer was the right one.
 */
const FOOLERS: readonly (readonly [RegExp, string])[] = [
  [/\bdonkeys?\b/i, 'A donkey'],
  [/\b(bull)?frogs?\b/i, 'A frog'],
  [/\bcasseroles?\b/i, 'A casserole'],
  [/\bbagpipes?\b/i, 'A set of bagpipes'],
  [/\bcamels?\b/i, 'A camel'],
  [/\b(fish|fishes|whales?)\b/i, 'A fish'],
  [/\bapes?\b/i, 'An ape'],
  [/\bmonkeys?\b/i, 'A monkey'],
  [/\b(pigs?|swine)\b/i, 'A pig'],
  [/\bgoats?\b/i, 'A goat'],
  [/\bwoodpeckers?\b/i, 'A woodpecker'],
  [/\b(roosters?|hens?|chickens?)\b/i, 'A chicken'],
  [/\bostrich(es)?\b/i, 'An ostrich'],
  [/\bpeacocks?\b/i, 'A peacock'],
  [/\bpenguins?\b/i, 'A penguin'],
  [/\belephants?\b/i, 'An elephant'],
  [/\bgiraffes?\b/i, 'A giraffe'],
  [/\b(turtles?|tortoises?)\b/i, 'A turtle'],
  [/\bdinosaurs?\b/i, 'A dinosaur'],
  [/\bunicorns?\b/i, 'A unicorn'],
  [/\bbears?\b/i, 'A bear'],
  [/\blions?\b/i, 'A lion'],
  [/\b(oxen|ox|cows?|bulls?)\b/i, 'A cow'],
  [/\b(horses?|mules?)\b/i, 'A horse'],
  [/\b(sheep|rams?|ewes?)\b/i, 'A sheep'],
  [/\bpigeons?\b/i, 'A pigeon'],
  [/\b(ravens?|crows?)\b/i, 'A raven'],
  [/\b(birds?|quails?|sparrows?|eagles?|owls?|storks?)\b/i, 'A bird'],
  [/\b(sheep)?dogs?\b/i, 'A dog'],
  [/\bcats?\b/i, 'A cat'],
  [/\bfox(es)?\b/i, 'A fox'],
  [/\b(mouse|mice)\b/i, 'A mouse'],
  [/\bants?\b/i, 'An ant'],
  [/\b(bees?|hornets?)\b/i, 'A bee'],
  [/\b(locusts?|grasshoppers?)\b/i, 'A grasshopper'],
  [/\bworms?\b/i, 'A worm'],
  [/\bgiants?\b/i, 'A giant'],
  [/\bcheeses?\b/i, 'A piece of cheese'],
  [/\blunch(es)?\b/i, 'Somebody’s lunch'],
  [/\bsnacks?\b/i, 'A snack'],
  [/\bbeards?\b/i, 'A beard'],
  [/\b(hair|haircuts?)\b/i, 'A haircut'],
  [/\bbeds?\b/i, 'A bed'],
  [/\baxes?\b/i, 'An axe'],
  [/\bribs?\b/i, 'A rib'],
  [/\bapples?\b/i, 'An apple'],
  [/\bgrapes\b/i, 'A bunch of grapes'],
  [/\b(stew|soup)\b/i, 'A bowl of stew'],
  [/\bcakes?\b/i, 'A cake'],
  [/\bcucumbers?\b/i, 'A cucumber'],
  [/\bonions?\b/i, 'An onion'],
  [/\bhoney\b/i, 'A jar of honey'],
  [/\bbaggage\b/i, 'A pile of baggage'],
  [/\barmou?r\b/i, 'A suit of armor'],
  [/\bcoats?\b/i, 'A coat'],
  [/\bbelts?\b/i, 'A belt'],
  [/\b(sandals?|shoes?)\b/i, 'A sandal'],
  [/\bbaskets?\b/i, 'A basket'],
  [/\btrumpets?\b/i, 'A trumpet'],
  [/\bwindows?\b/i, 'A window'],
  [/\broofs?\b/i, 'A roof'],
  [/\bchariots?\b/i, 'A chariot'],
  [/\bneedles?\b/i, 'A needle'],
  [/\bstitch(es)?\b/i, 'A stitch'],
  [/\bseashells?\b/i, 'A seashell'],
  [/\bpearls?\b/i, 'A pearl'],
  [/\bropes?\b/i, 'A rope'],
  [/\bbirthdays?\b/i, 'A birthday'],
  [/\bearthquakes?\b/i, 'An earthquake'],
  [/\btowers?\b/i, 'A tower'],
  [/\bwalls?\b/i, 'A wall'],
  [/\bgates?\b/i, 'A gate'],
  [/\bmoon\b/i, 'The moon'],
  [/\bplants?\b/i, 'A plant'],
  [/\btrees?\b/i, 'A tree'],
];
const COUNTED = ['None', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten'];

/** "I got 8 of 10 on Did That Happen? A donkey fooled me." The score (and the level, if it has one) and who did it, and not one answer. */
export function shareLine(round: Round): string {
  const missed = missedIn(round);
  const fooler = FOOLERS.find(([word]) => missed.some(c => word.test(c.say)))?.[1];
  const who =
    missed.length === 0 ? 'Nothing got past me.'
    : missed.length === round.said.length ? 'Every single one fooled me.'
    : fooler ? `${fooler} fooled me.`
    : `${COUNTED[missed.length]} of them fooled me.`;
  const at = levelWord(levelOf(round));
  return `I got ${scoreWords(round)}${at && `${at},`} on Did That Happen? ${who}`;
}

/* ------------------------------ fitting the words ------------------------------ */

/** About how wide each word is in Playfair Display, in parts of its size. */
function widths(text: string): number[] {
  return text.split(' ').map(word => {
    let n = 0;
    for (const c of word) n += /[ijlI.,;:!’]/.test(c) ? 0.3 : /[ftr]/.test(c) ? 0.42 : /[mwMW]/.test(c) ? 0.88 : /[A-Z]/.test(c) ? 0.69 : 0.557;
    return n;
  });
}
/** How many lines words of these widths take at a size, in a box this wide. */
function rows(words: number[], size: number, width: number): number {
  let lines = 1;
  let x = 0;
  for (const word of words) {
    const w = word * size;
    if (x > 0 && x + 0.25 * size + w > width) {
      lines++;
      x = w;
    } else x += w + (x > 0 ? 0.25 * size : 0);
  }
  return lines;
}
export const linesAt = (text: string, size: number, width: number): number => rows(widths(text), size, width);

/** The largest size from `big` down to `least` at which the words fit the box. `lead` is how tall a line is. */
export function fitSize(text: string, width: number, height: number, big: number, least: number, lead = 1.34): number {
  const words = widths(text);
  for (let size = Math.round(big); size > least; size--) if (rows(words, size, width) * size * lead <= height) return size;
  return least;
}

/**
 * The narrowest the box can be before the words need another line. Centred words set in it fall into lines of about the
 * same length, and none of them ends with one small word on a line of its own.
 *
 * One line has nothing to even out, and keeps the whole box. And the box is never narrower than its longest word, which
 * would be broken in two, with something to spare: the widths here are only about what the letters really have.
 */
export function evenWidth(text: string, size: number, width: number): number {
  const words = widths(text);
  const lines = rows(words, size, width);
  if (lines === 1) return width;
  const least = Math.max(size * 3, Math.max(...words) * size * SPARE);
  let w = width;
  while (w - 3 >= least && rows(words, size, w - 3) === lines) w -= 3;
  return Math.min(width, Math.ceil(w * 1.015));
}
const SPARE = 1.1;
