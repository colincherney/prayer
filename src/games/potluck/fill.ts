// Puts a card into a line, so that it reads like a sentence somebody meant to say.
//
//   fill('The one thing Noah forgot to pack was ____.', 'a second pair of sandals')
//   fill('____ has started to smell.', 'forty days of snacks')   // "Forty days of snacks has started to smell."
//
// A card is written as a few words with no capital (unless it is a name) and no full stop, but the ones that arrive
// every day were written by a machine, so nothing is taken on trust: a card may come with a full stop, a question mark
// or stray spaces of its own, and a line may have lost its blank.
// Plain TypeScript with no React, so that the tests can run it.

/** A piece of the sentence: words from the line, words from the card, or the gap where a card will go. */
export type Bit = { text: string; from: 'line' | 'card' | 'gap' };
/** What must stay together on one row: a word and whatever is stuck to it (a comma, a closing quote). */
export type Word = Bit[];

const BLANK = /_{2,}/;
const LETTER = 'A-Za-z\\u00C0-\\u00D6\\u00D8-\\u00F6\\u00F8-\\u024F';
/** The first letter of a card, past any quote or bracket it opens with. */
const FIRST_LETTER = new RegExp(`^([^${LETTER}0-9]*)([${LETTER}])`);
const ENDS_IN_WORD = new RegExp(`[${LETTER}0-9,;:.!?)]$`);
const STARTS_WITH_WORD = new RegExp(`^[${LETTER}0-9(\\u201C]`);
/** "St. ____" is not the start of a sentence. */
const SHORT_FOR = /(?:^|\s)(?:St|Mt|Mr|Mrs|Ms|Dr|Fr|Sr|Jr|vs|No)\.$/;
/** What a card ends with: a mark, and perhaps the quote or bracket it stands inside. */
const CARD_END = /(\.{3}|\u2026|[.!?]+)(["\u201D\u2019)]*)$/;
/** The mark the line has straight after its blank, past a closing quote or bracket. */
const LINE_MARK = /^(["\u201D\u2019)]*)(\.{3}|\u2026|[.!?])/;

/** One space between words, none before a full stop, and always a blank to fill. */
function tidyLine(line: string): string {
  const neat = line.replace(/\s+/g, ' ').replace(/ ([.,;:!?\u2026])/g, '$1').trim();
  // A line that lost its blank is answered instead: "Why did Jonah run? Forty days of snacks."
  return BLANK.test(neat) ? neat : `${neat} ____.`.trim();
}

/** A card's own words, without stray spaces or a comma it has no use for. */
export const tidyCard = (card: string): string => card.replace(/\s+/g, ' ').replace(/^[\s_,;:.]+|[\s_,;:\u2013\u2014-]+$/g, '');

/** Whether a sentence begins where `before` stops. */
function startsSentence(before: string): boolean {
  const bare = before.trimEnd();
  const unquoted = bare.replace(/["\u201C\u2018(]+$/, '').trimEnd();
  if (!unquoted) return true;
  // what somebody says begins with a capital: Goliath said, "____"
  if (unquoted !== bare && /[,:]$/.test(unquoted)) return true;
  return /[.!?]$/.test(unquoted) && !unquoted.endsWith('...') && !SHORT_FOR.test(unquoted);
}

/** The card as it stands in the line, and what comes after it, once they have agreed on how to end. */
function join(before: string, card: string, after: string): { card: string; after: string } {
  let words = tidyCard(card);
  let rest = after;
  const end = CARD_END.exec(words);
  const mark = LINE_MARK.exec(rest);
  if (end) {
    const [whole, own, close] = end;
    const dropOwn = () => (words = words.slice(0, words.length - whole.length) + close);
    const dropLine = () => (rest = mark![1] + rest.slice(mark![0].length));
    if (/^\.{1,2}$/.test(own)) dropOwn();
    else if (mark?.[2] === '.') dropLine();
    else if (mark && own !== '...' && own !== '\u2026') {
      // both have a mark, and one of them goes: a question stays a question
      if (own.includes('?') || mark[2] !== '?') dropLine();
      else dropOwn();
    } else if (!mark) rest = rest.replace(/^,/, '');
  }
  if (startsSentence(before)) words = words.replace(FIRST_LETTER, (_all, quote: string, letter: string) => quote + letter.toUpperCase());
  // "The" belongs to the start of a sentence, not to the middle of one
  else words = words.replace(/^(A|An|The)(?= )/, word => word.toLowerCase());
  return { card: words, after: rest };
}

/** The sentence in pieces, in order. With no card, the gap is left open. */
function bits(line: string, card: string | null): Bit[] {
  const [first, ...others] = tidyLine(line).split(BLANK);
  const out: Bit[] = [];
  let said = '';
  const add = (text: string, from: Bit['from']) => {
    if (!text && from !== 'gap') return;
    out.push({ text, from });
    said += from === 'gap' ? '_' : text;
  };
  const empty = card === null || !tidyCard(card);
  add(ENDS_IN_WORD.test(first) ? `${first} ` : first, 'line');
  others.forEach((after, i) => {
    const filled = empty ? { card: '', after } : join(said, card, after);
    add(filled.card, empty ? 'gap' : 'card');
    const next = STARTS_WITH_WORD.test(filled.after) ? ` ${filled.after}` : filled.after;
    add(i < others.length - 1 && ENDS_IN_WORD.test(next) ? `${next} ` : next, 'line');
  });
  return out;
}

/** The whole sentence, with the card in its place. */
export function fill(line: string, card: string): string {
  return bits(line, card)
    .map(b => (b.from === 'gap' ? '____' : b.text))
    .join('')
    .trim();
}

/** The sentence as words to draw one after another, each knowing whether it came from the card. */
export function wordsOf(line: string, card: string | null): Word[] {
  const words: Word[] = [];
  let word: Word = [];
  const close = () => {
    if (word.length) words.push(word);
    word = [];
  };
  for (const b of bits(line, card)) {
    if (b.from === 'gap') {
      word.push(b);
      continue;
    }
    b.text.split(' ').forEach((text, i) => {
      if (i) close();
      if (text) word.push({ text, from: b.from });
    });
  }
  close();
  return words;
}

/** The line as somebody would read it out, for people who listen to the screen. */
export const aloud = (line: string): string => tidyLine(line).replace(new RegExp(BLANK, 'g'), 'blank');

/** The longest the line can get with any of these cards, so that room can be kept for it. */
export function longest(line: string, cards: readonly string[]): string | null {
  return cards.reduce<string | null>((best, c) => (best === null || fill(line, c).length > fill(line, best).length ? c : best), null);
}
