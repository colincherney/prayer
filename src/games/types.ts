// What the games are made of: one shape for each kind of puzzle. The ones built into the app (src/games/packs) and the
// ones the app's AI adds every day (table public.game_content) have the same shape, and both are checked against the
// same rules before they are shown (src/games/content/check.ts).
// Types only: the tests and the server's own copy can read this file on its own.

import type { Known } from './level';

/** How well known it is, for Easy and Hard: 1, 2 or 3 (see level.ts). Left out: 2. */
type Graded = { level?: Known };

/** Manna: a five-letter word that stands in a verse. One for each day, the same for everybody. */
export type WordItem = Graded & {
  /** Five letters, a to z, lower case. */
  word: string;
  /** "Psalm 23:1". */
  ref: string;
  /** The whole verse, King James, word for word. The word is in it. */
  text: string;
  /** One short nudge that does not say the word or the book. Up to 90 letters. */
  hint: string;
};

/** Crosswords: one answer and its clue. The grid is made from these by code (src/games/cross/grid.ts). */
export type ClueItem = Graded & {
  /** Three to nine letters, A to Z, no spaces. */
  answer: string;
  /** Up to 70 letters. Never holds the answer. May have one blank ("____") to fill. */
  clue: string;
  /** The verse it comes from, when it comes from one. */
  ref?: string;
};

/** A finished little crossword. `rows` has a letter for each white square and '.' for each black one. */
export type CrossItem = {
  rows: string[];
  across: { n: number; r: number; c: number; answer: string; clue: string; ref?: string }[];
  down: { n: number; r: number; c: number; answer: string; clue: string; ref?: string }[];
};

/** Who Am I?: somebody from the Bible, or a saint, told in five clues. */
export type WhoItem = Graded & {
  name: string;
  /** Five, the hardest first. Each is said by the person ("I built..."), up to 90 letters, and none says the name. */
  clues: [string, string, string, string, string];
  /** Five other names that could be right, of the same sort, so that the choice is a real one. */
  wrong: [string, string, string, string, string];
  /** One sentence on who they were, up to 160 letters. */
  about: string;
  /** Where to read about them ("Ruth 1:16"). A saint from after the Bible has the feast day instead ("4 October"). */
  ref: string;
};

/** Did That Happen?: a line that is true, or is a tall tale. */
export type FactItem = Graded & {
  /** Up to 110 letters, ending with a full stop. */
  say: string;
  /** Whether it is so, as the Bible (or plain history) tells it. */
  yes: boolean;
  /** One sentence on what really happened, up to 160 letters. */
  why: string;
  ref: string;
};

/** Emoji Stories: a story told in two to six pictures. */
export type EmojiItem = Graded & {
  emoji: string;
  /** "Jonah and the great fish". Up to 40 letters. */
  title: string;
  /** Three other stories it could be taken for. */
  wrong: [string, string, string];
  /** One warm or funny sentence about it, up to 140 letters. */
  line: string;
  ref: string;
};

/** Four Baskets: sixteen words that belong in four baskets of four. Each word fits one basket only. */
export type BasketsItem = Graded & {
  /** The easiest basket first. `name` up to 40 letters (it may have one "____"), each word up to 14. */
  baskets: [Basket, Basket, Basket, Basket];
};
export type Basket = { name: string; words: [string, string, string, string] };

/** Potluck: a line with a blank ("____") to fill, up to 110 letters. */
export type PotlineItem = { line: string };
/** Potluck: a card that can fill a blank, up to 60 letters, lower case unless it is a name, with no full stop. */
export type PotcardItem = { card: string };

/** Crossroads: a Bible story with three places where you say what happens next, and then what really did. */
export type RoadItem = Graded & {
  title: string;
  ref: string;
  /** Two or three short sentences that set the scene, up to 280 letters. */
  start: string;
  steps: [RoadStep, RoadStep, RoadStep];
  /** What the Bible says happened, in plain words, up to 320 letters. */
  truth: string;
  /**
   * The sign at each crossroads that is how it really went, counted from 0. Only the stories the AI adds say it here: the
   * true way through the ones that come with the app is in crossroads/truth.ts. Without it a story has no Hard.
   */
  way?: number[];
};
export type RoadStep = {
  /** "The wind picks up. What does Peter do?" Up to 120 letters. */
  ask: string;
  /** Two or three ways on. `say` up to 60 letters; `then` is what comes of it, up to 200, gentle or funny. */
  options: { say: string; then: string }[];
};

export type Items = {
  word: WordItem;
  clue: ClueItem;
  cross: CrossItem;
  who: WhoItem;
  fact: FactItem;
  emoji: EmojiItem;
  baskets: BasketsItem;
  potline: PotlineItem;
  potcard: PotcardItem;
  road: RoadItem;
};
export type Kind = keyof Items;
export const KINDS: readonly Kind[] = ['word', 'clue', 'cross', 'who', 'fact', 'emoji', 'baskets', 'potline', 'potcard', 'road'];
/** The kinds where everybody gets the same one on the same day. */
export const DAILY: readonly Kind[] = ['word', 'cross', 'who'];
