// The words of a room and who stands where: everything on the party's pages that can be worked out without drawing
// anything. No React here, so that the tests can run it (tests/games-party-ui.test.cjs).

import { mixed, stream } from '../../day';
import { evenWidth } from '../../happened/words';
import type { Level } from '../../level';
import { SPOKEN } from '../letters';
import { CODE_LETTERS } from '../messages';
import { TINTS, type PartyGame, type Player } from '../types';

/** How many letters a room's code has. */
export const CODE_LENGTH = 4;

/** The party games in the order they are offered: the one that is only ever played together comes first. */
export const PARTY_GAMES: readonly PartyGame[] = ['potluck', 'happened', 'whoami', 'emoji', 'crossroads'];
export const isPartyGame = (x: unknown): x is PartyGame => PARTY_GAMES.includes(x as PartyGame);

/**
 * What each level means when a room plays it (engine.ts and decks.ts do it), short enough for one line. Medium says what
 * the game is. There is nothing to be good at in Potluck, so there is nothing to pick.
 */
export const ROOM_LEVELS: Readonly<Record<Exclude<PartyGame, 'potluck'>, Readonly<Record<Level, string>>>> = {
  happened: { easy: 'The well known ones, and more time to think.', medium: 'Is it in the Bible, or is it a tall tale?', hard: 'The sly ones, the kind that fool everybody.' },
  whoami: { easy: 'Two clues to begin with, and more time.', medium: 'Five clues, the hardest first. Who is it?', hard: 'Five names, and people from the small print.' },
  emoji: { easy: 'Famous stories, and only three titles.', medium: 'A Bible story in little pictures. Which one?', hard: 'Six titles, and stories from the small print.' },
  crossroads: { easy: 'Stories most of us know, and more time.', medium: 'Everybody votes on what happens next.', hard: 'Stories that hardly anybody tells.' },
};

/* ------------------------------ the code ------------------------------ */

// A code has no vowels in it (messages.ts), so hardly any word can be taken for one.
const WORD = new RegExp(`\\b[${CODE_LETTERS}]{${CODE_LENGTH}}\\b`);
const ANY_WORD = new RegExp(WORD.source, 'i');
/** Longer than this is a message, and not somebody typing one letter too many. */
const TYPED = 8;

/**
 * The room's code out of whatever was typed or pasted: one letter so far, "ktrw", "K T R W", a whole invitation, or
 * its link. Always capitals, never more than four, and nothing at all from a message with no code in it.
 */
export function codeIn(text: string): string {
  const letters = text.replace(/[^a-z]/gi, '').toUpperCase();
  const typed = [...letters].filter(c => CODE_LETTERS.includes(c)).join('').slice(0, CODE_LENGTH);
  if (letters.length <= CODE_LENGTH) return typed;
  // letters that were read out one by one are put back together first
  const message = text.replace(/\b([a-z])[ -]([a-z])[ -]([a-z])[ -]([a-z])\b/gi, '$1$2$3$4');
  const link = /[?&]code=([a-z]+)/i.exec(message)?.[1];
  const found = link && ANY_WORD.test(link) ? link : (WORD.exec(message) ?? ANY_WORD.exec(message))?.[0];
  return found?.toUpperCase().slice(0, CODE_LENGTH) ?? (letters.length <= TYPED ? typed : '');
}

/** The first letter in `text` that no code ever has, if it holds one and is short enough to have been typed. */
export const strayLetter = (text: string): string | null => {
  const letters = text.replace(/[^a-z]/gi, '').toUpperCase();
  return letters.length > CODE_LENGTH ? null : ([...letters].find(c => !CODE_LETTERS.includes(c)) ?? null);
};

/**
 * What the field holds after its text has changed from `code` to `text`, and a letter in it that no code has. A message
 * pasted in after a letter or two counts by itself. `over`: nobody answered to the code that is there, so the next
 * letter begins a new one.
 */
export function typing(code: string, text: string, over = false): { code: string; stray: string | null } {
  const more = text.startsWith(code) ? text.slice(code.length) : '';
  const pasted = more.replace(/[^a-z]/gi, '').length >= CODE_LENGTH && codeIn(more).length === CODE_LENGTH;
  const said = more && (pasted || over) ? more : text;
  return { code: codeIn(said), stray: strayLetter(said) };
}

/** What a link or a screen hands over as a code: four letters, or nothing. */
export function wholeCode(raw: unknown): string | null {
  const code = typeof raw === 'string' ? codeIn(raw) : '';
  return code.length === CODE_LENGTH ? code : null;
}

/** "K, T, R, W", so that a screen reader says the letters one by one. */
export const spelled = (code: string): string => [...code].join(', ');

/** "king, tent, Ruth, well": how the same letters are read out to somebody across the room. */
export const readOut = (code: string): string => [...code].map(c => SPOKEN[c] ?? c).join(', ');

/* ------------------------------ on the way in, and when it does not work ------------------------------ */

/** When you are not in a room, or not yet. */
export type Trouble =
  /** Still looking, or opening one. */
  | 'finding'
  /** Nobody has answered yet, and we are asking again. */
  | 'asking'
  | 'nobody'
  | 'full'
  /** You were in it, and now there is nothing to hear. */
  | 'lost'
  /** You were in it, and the host has closed it. */
  | 'closed'
  /** It never got as far as a room. */
  | 'offline'
  /** It did not either, and that is the server's doing. */
  | 'shut'
  /** You are in it, and there is a line on this page that your app does not have. */
  | 'newer';

/** What the board says. */
export const BOARD: Readonly<Record<Trouble, string>> = { finding: 'One moment', asking: 'One moment', nobody: 'Nobody home', full: 'Full house', lost: 'The fire is out', closed: 'The fire is out', offline: 'No connection', shut: 'Not just now', newer: 'A new page' };

/** When a room has not answered for a while. */
export const noAnswer = (code: string): string => `No answer from ${code} yet. Your friend\u2019s phone may be asleep.`;

/** And the one sentence under it. `code`: the room that was looked for. Null for somebody opening a room of their own. `slow`: it has been a while. */
export function troubleWords(what: Trouble, code: string | null, slow = false): string {
  switch (what) {
    case 'finding':
      // (most often the host's phone is asleep. The server sleeps too when nobody plays, and takes some seconds to wake up)
      if (slow) return code ? noAnswer(code) : 'Still finding some letters. This can take a few seconds.';
      return code ? `Looking for the room ${code}.` : 'Lighting the fire and finding some letters.';
    case 'asking':
      return code ? noAnswer(code) : 'No answer yet.';
    case 'nobody':
      return `Nobody is in the room ${code ?? ''} just now. Ask your friend to open the app, and try again.`;
    case 'full':
      return 'Eight is as many as fit round one fire, and they got there first.';
    case 'lost':
      return code ? 'We have lost the host. If they come back, so do you.' : 'Your internet wandered off. If it comes back, so does the room.';
    case 'closed':
      return 'The host has closed the room. Thank you for coming.';
    case 'shut':
      return 'Rooms for friends are not working just now. It is not your internet, and the pals are ready to play.';
    case 'offline':
      return 'We could not get through. Is your internet on?';
    case 'newer':
      return 'This page is not in your app yet, but the next one may be. Update Saint Central to have them all.';
  }
}

/** Under the four letters, when nobody answers to them. They may be wrong, or the friend may have put the phone down. */
export const noRoom = (code: string): string => `Nobody answers to ${code} yet. Your friend needs the room open on their screen. Are the letters right?`;

/** On the last page, once the host is no longer there. */
export const HOST_GONE = {
  home: 'The host has gone home. Good game.',
  quiet: 'We have lost the host. If they come back, so do you.',
} as const;

/** In the middle of a game it stands where the name of the game was, so that nothing on the page moves. And round the fire. */
export const WAITS_FOR_HOST = 'Waiting for the host';
export const HOST_QUIET = 'We cannot hear the host just now. They may be sending an invitation.';

/** What a game is called and a sentence after it, as it is read out. Two of them already end in a question mark. */
export const nameThen = (name: string, line: string): string => `${name}${/[?!.]$/.test(name) ? '' : '.'} ${line}`;

/** Under a question somebody was not in, or answered too late: why there are no points for it. `last`: there are no more. */
export const forFun = (last: boolean): string => `You came in halfway, so that one was for fun.${last ? '' : ' The next one counts.'}`;
export const TOO_LATE = 'Your answer came a moment too late to count.';
export const voteTooLate = (last: boolean): string => `Your vote came too late for this one.${last ? '' : ' The next one counts.'}`;

/* ------------------------------ who is who ------------------------------ */

/** "the blue lamb". `species` is the kind of pal it is; its own name is never put next to a person. */
export const nameFor = (tint: number, species: string): string => `the ${(TINTS[tint] ?? TINTS[0]).name} ${species.toLowerCase()}`.trim();

/** For the start of a sentence. */
export const capital = (words: string): string => words.charAt(0).toUpperCase() + words.slice(1);

/** "you", "you and the blue lamb", "you, the blue lamb and the green dove". */
export const together = (names: readonly string[]): string => (names.length < 2 ? (names[0] ?? '') : `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`);

/** Yourself first, and everyone else in the order they are given. */
export const meFirst = <T extends { id: string }>(players: readonly T[], me: string): T[] => [...players.filter(p => p.id === me), ...players.filter(p => p.id !== me)];

/**
 * The line under the fire: how to get somebody else there, or which one of them you are. (How many have come is there
 * to be seen.) `name` is what the others call you. `friends`: it is a room with a code. A full room is the host's to
 * know: nobody else can come.
 */
export function fireLine(here: number, most: number, name: string, isHost: boolean, friends: boolean): string {
  if (here <= 1) return friends ? 'Read the letters to a friend, or send the invite.' : 'Just you so far. It takes two to start.';
  if (here >= most && isHost) return `All ${most} places are taken. What a crowd.`;
  return `You are ${name}. Tap it to say hi.`;
}

/**
 * What has happened round the fire between one picture of it and the next: somebody came, went, came back to their
 * phone, or poked their pal. Null when it is nothing to speak of, or something I did myself.
 */
export function newsOf(before: readonly Player[], now: readonly Player[], me: string, nameOf: (p: Player) => string): string | null {
  const was = (p: Player) => before.find(b => b.id === p.id);
  const others = now.filter(p => p.id !== me);
  const say = (p: Player | undefined, what: string) => (p ? `${capital(nameOf(p))} ${what}.` : null);
  return (
    say(others.find(p => !was(p)), 'is here') ??
    say(before.find(p => p.id !== me && !now.some(n => n.id === p.id)), 'went home') ??
    say(others.find(p => p.here && was(p)?.here === false), 'is back') ??
    say(others.find(p => !!p.hops && p.hops !== was(p)?.hops), 'says hello')
  );
}

/** What the host reads on the last page when others have poked their pal there, which means "one more". */
export function oneMore(names: readonly string[], of: number): string | null {
  if (!names.length) return null;
  if (names.length === of && of > 1) return 'Everybody wants one more.';
  if (names.length > 2) return `${names.length} of them want one more.`;
  return `${capital(together(names))} ${names.length > 1 ? 'want' : 'wants'} one more.`;
}

/** What is said before somebody leaves. `friends`: it is a room for friends, and not a game with the pals. */
export function leaving(isHost: boolean, friends: boolean): { title: string; words: string; stay: string } {
  if (!friends) return { title: 'Stop here?', words: 'The pals will not mind. This game just ends.', stay: 'Keep playing' };
  return isHost
    ? { title: 'Put the fire out?', words: 'You are the host, so when you leave, the room closes for everyone.', stay: 'Stay' }
    : { title: 'Leave the game?', words: 'The others can play on. The same code lets you back in.', stay: 'Stay' };
}

/* ------------------------------ an answer ------------------------------ */

/**
 * How wide the words of an answer may run in a button `wide` across, so that two lines of them come out about as long as
 * each other. Never less than its longest word needs: evenWidth only looks at where a line can be broken, and a name by
 * itself ("Nebuchadnezzar") has no such place, so it would be squeezed until it broke in the middle.
 */
export function answerWidth(label: string, size: number, wide: number): number {
  const longest = Math.max(...label.split(' ').map(word => word.length));
  return Math.min(wide, Math.max(evenWidth(label, size, wide), Math.ceil(longest * size * WIDE_LETTER)));
}
/** A letter of Playfair SemiBold is this wide at most, for its size, taken over a whole word. */
const WIDE_LETTER = 0.66;

/**
 * Who had it right. `names` are in the order they should be said, with "you" first; `of` is how many were asked. Two
 * names at most: three take a second line, and then the answers would jump up just as the card turns.
 */
export function gotIt(names: readonly string[], of: number): string {
  if (!names.length) return 'Nobody got that one. Sneaky.';
  if (names.length === of && of > 2) return 'Everyone got it.';
  if (names.length > 2) return names[0] === 'you' ? `You and ${names.length - 1} others got it.` : `${names.length} of ${of} got it.`;
  return `${capital(together(names))} got it.`;
}

/** The first words to somebody about their own answer. Three ways to say each, so that they do not all sound the same. */
const RIGHT_WORDS = ['You knew it.', 'Right you are.', 'Well spotted.'] as const;
const WRONG_WORDS = ['That one got you.', 'It fooled you.', 'Not this time.'] as const;
export const toYou = (right: boolean, round: number): string => (right ? RIGHT_WORDS : WRONG_WORDS)[round % 3];

/* ------------------------------ the last page ------------------------------ */

export type Placed = { player: Player; place: number };

/** Everyone, best score first. Those with the same score share a place, and the next place is skipped (1, 1, 3). */
export function placed(players: readonly Player[]): Placed[] {
  return [...players]
    .sort((a, b) => b.score - a.score || a.tint - b.tint)
    .map(player => ({ player, place: 1 + players.filter(p => p.score > player.score).length }));
}

/**
 * Who stands up on the hay, from left to right, and who is beside it. Everyone in the first three places is up there,
 * so a tie can bring along a fourth (or the whole room). The best is in the middle, the next on the left, the next on
 * the right, and so on outwards.
 */
export function podium(players: readonly Player[]): { hay: Placed[]; beside: Placed[] } {
  const all = placed(players);
  const hay: Placed[] = [];
  all.filter(p => p.place <= 3).forEach((p, i) => (i % 2 ? hay.unshift(p) : hay.push(p)));
  return { hay, beside: all.filter(p => p.place > 3) };
}

/** "You won", "The blue lamb won", "You and the blue lamb won". */
export function headline(all: readonly Placed[], me: string, nameOf: (p: Player) => string): string {
  const best = all.filter(p => p.place === 1).map(p => p.player);
  if (best.length > 1 && best.length === all.length) return best[0].score > 0 ? 'Everybody won' : 'A perfect tie';
  if (best.length > 2) return `A tie for first, all ${best.length} of them`;
  return `${capital(together(meFirst(best, me).map(p => (p.id === me ? 'you' : nameOf(p)))))} won`;
}

// Short enough for one line on the smallest phone. Each is said of a person or of a pal.
/** For whoever came first. */
const CROWNS = ['Champion of the fire.', 'First pick of the snacks.', 'Fair and square.'] as const;
/** For whoever came last. */
const LAST = ['The last shall be first.', 'Took the scenic route.', 'Carried the lantern.', 'Left some points for us.'] as const;
/** For everybody else. There is no wrong one to get. */
const KIND = [
  'Kept the fire going.',
  'Brought the snacks.',
  'Clapped the loudest.',
  'Wore the nicest sandals.',
  'Found the comfiest hay.',
  'Rested between ideas.',
  'Hummed, and in tune.',
  'Laughed the longest.',
  'Made us all feel clever.',
  'Told the best joke.',
] as const;

/** A number from a few words, so that every phone in the room picks the same lines. */
export const seedOf = (words: string): number => [...words].reduce((n, c) => (Math.imul(n, 31) + c.charCodeAt(0)) >>> 0, 7);

/** A kind line for each person: the same on every phone, and no two people get the same one. */
export function kindLines(all: readonly Placed[], seed: number): Record<string, string> {
  const next = stream(seed);
  const lines = { first: mixed(CROWNS, next), last: mixed(LAST, next), rest: mixed(KIND, next) };
  const bottom = Math.max(...all.map(p => p.place));
  const out: Record<string, string> = {};
  for (const { player, place } of all) {
    const own = place === 1 ? lines.first : place === bottom ? lines.last : lines.rest;
    out[player.id] = (own.length ? own : lines.rest).shift()!;
  }
  return out;
}
