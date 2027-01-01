/**
 * generate-games: new puzzles for the games on Prayer Island, every night, from a very cheap AI, and kept for good.
 *
 * WHAT IT DOES. The database calls it every night from 04:00 UTC, five times, twelve minutes apart (20270101_game_content.sql).
 * The first call mostly does all of the work and the others find nothing left to do. A call reads what there is, asks many small
 * questions at once, looks at every answer twice, and adds what is good to public.game_content. One question that fails loses
 * only its own part. With {"fill": true} it fills the shelves instead: the same work, every two minutes, until there is enough
 * (select private.fill_the_shelves();). With {"dry": true} it shows a night's work and saves nothing. {"only": ["fact"]}: one kind.
 * Cards and clues walk through the Bible on two roads (ROADS), a thousand places and more each, in a mixed order, and go on where
 * they were the night before. The writer is shown what has been told of a place, and a verse that has its two cards not at all.
 * The crossword, and everything that can be, is made by code: on a night without any AI there is still a word and a crossword.
 *
 * THE SIX GUARDS between the AI and the phone:
 * 1. Plain rules (wrongWith): length, ordinary letters, no answer given away, no sad, crude, divisive or frightening words, no
 *    brands. The same as the phone's own (src/games/content/check.ts), and stricter.
 * 2. Nothing twice (sameThing): not in other words either, not from another Gospel, and no third card about one verse.
 * 3. A second reading. Another question holds each line against the Bible's own words, and is not told which ones are meant to be
 *    true. What those words do not settle is thrown away. Pictures and baskets have to be solved by somebody who does not know the
 *    answer, and Potluck cards are looked at for their manners.
 * 4. Two days. Nothing goes out before the day after tomorrow, so somebody can read it first: select * from private.game_news;
 * 5. The phone looks at every puzzle again before it shows it.
 * 6. People. "Something wrong?" on the back of a card: when three of them say so it is switched off until somebody has looked.
 *
 * WHAT IT COSTS, in US cents (1 January 2027; counted with a pretend model on the real King James text, over a whole year):
 *   a night     0.29  (30 cards 0.17, 40 clues 0.07, the rest 0.05), and 0.6 at the very most: NIGHT_USD
 *   the filling 20    for 2,000 cards, 3,000 clues and the rest, in one to two hours, and 50 at the very most
 *   a year      80    It would be 106, but places that have been told in full cost nothing more.
 * Thirty good cards a night last for about two months after the filling and then get fewer (16 a night after four months, 5 after
 * nine): what the gentle stories hold that is odd or funny comes to an end at some six thousand cards. The clues last eight months.
 * Ten times as many every night would be 10 dollars a year, and the Bible's gentle stories would be used up in a few weeks.
 * - The money is put aside in the database before a question goes out (game_desk), as dear as it can get, so however often this is
 *   called, by whomever, and however badly it ends, no more goes out than the ceiling says.
 * - Half price: service_tier "flex", the same discount as OpenAI's Batch without its files and its day of waiting. When there is no
 *   place at that price nothing is paid, and the next call tries again; from the fourth call of a night on the full price is paid.
 *   OpenAI calls flex a beta. If it goes, the nights cost twice as much and still fit under the ceiling.
 * - Questions stay under 1,024 tokens. From there on OpenAI keeps a copy for the next time and takes a quarter more for it.
 * - No thinking (reasoning_effort "none"), and plain lines for answers instead of JSON: a third fewer words to pay for.
 * - Others were looked at (Qwen3.7-Flash, Ministral 3B, Gemini 2.5 Flash-Lite, Claude Haiku). The cheapest of them would save less
 *   than 50 cents a year, for another key, another contract and another name in the privacy policy.
 * - NEVER switch on "share your data with OpenAI" for free tokens: the same account reads people's prayers.
 *
 * WHO MAY CALL IT: the database scheduler, with the key it keeps (see handle() at the foot). Secrets: OPENAI_API_KEY (is there
 * already) and, when OpenAI shuts this model down, GAMES_MODEL with the name of the next one. Put its price into PRICES as well: one
 * that is not known is taken to be ten times as dear, and most of the night is left out.
 *
 * It stands alone, in plain letters, so that it can be pasted into the dashboard. Tests: tests/games-generate.test.cjs.
 */

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.105.1';

/** The model, unless the secret GAMES_MODEL names another. */
export const MODEL = 'gpt-6-luna';
/** Dollars for a million tokens read and written, at the full price. */
export const PRICES: Readonly<Record<string, { read: number; written: number }>> = { 'gpt-6-luna': { read: 0.1, written: 0.5 } };
/** What OpenAI takes off when it may answer in its own time (`service_tier: 'flex'`). */
const HALF = 0.5;
/**
 * The most that may go out in one night, in dollars, however often it is called and whatever goes wrong. A usual night takes
 * half of it, and at the full price nearly all of it. (The ceiling of the first fill is set where that is started: private.fill_the_shelves() in the migration.)
 */
export const NIGHT_USD = 0.006;
/** The name of the purse of the first fill. Every night has one of its own, named after the day. */
const FILLING = 'first fill';

export type Kind = 'word' | 'clue' | 'cross' | 'who' | 'fact' | 'emoji' | 'baskets' | 'potline' | 'potcard' | 'road';
export const KINDS: readonly Kind[] = ['word', 'clue', 'cross', 'who', 'fact', 'emoji', 'baskets', 'potline', 'potcard', 'road'];
/** The kinds where everybody gets the same one on the same day. */
export const DAILY: readonly Kind[] = ['word', 'cross', 'who'];
/** The days that are kept filled, counted from today (UTC). A puzzle that is for no day in particular goes out on the first of them. */
export const AHEAD: readonly number[] = [2, 3, 4];
/** How many GOOD ones a night adds, after all the checks. (Of the people one is the day's, and one is for the shelf.) */
export const NIGHTLY: Readonly<Record<Kind, number>> = { word: 1, clue: 40, cross: 1, who: 2, fact: 30, emoji: 3, baskets: 3, potline: 4, potcard: 12, road: 1 };
/** How many there are when the shelves are full: what the first fill works towards. */
export const SHELVES: Readonly<Partial<Record<Kind, number>>> = { clue: 3000, who: 190, fact: 2000, emoji: 100, baskets: 250, potline: 400, potcard: 1200, road: 110 };
/** Where a kind stops for good although more could be written: nobody needs more jokes than that. */
const ROOM: Readonly<Partial<Record<Kind, number>>> = { potline: 1000, potcard: 4000 };
/** How many lines one call asks for at most (the first fill: twice as many). */
const AT_ONCE: Readonly<Record<Kind, number>> = { word: 3, clue: 72, cross: 3, who: 4, fact: 60, emoji: 6, baskets: 6, potline: 14, potcard: 40, road: 2 };
/** How many of ten are good, until the log knows better. */
const USUAL: Readonly<Record<Kind, number>> = { word: 0.9, clue: 0.7, cross: 1, who: 0.8, fact: 0.54, emoji: 0.6, baskets: 0.6, potline: 0.7, potcard: 0.6, road: 0.7 };

/**
 * Supabase stops a function after 150 seconds on the free plan (400 on the paid one), and after two seconds of real computing
 * (docs, 31 Dec 2026). One call of this one is over in two minutes at the very most, and what it did not get to the next call does.
 */
const CALL_MS = 115_000;
/** So long an answer is waited for, and with less than this left no new question goes out. */
const ANSWER_MS = 50_000;
const LEAST_MS = 15_000;

const BUCKET = 'app-data';
/** The clues that come with the app, and what its other puzzles say (written by scripts/build-game-data.js). */
const STARTER_FILE = 'game-clues.json';
const DAY_MS = 86400000;

// ---------------------------------------------------------------------------------------------------------------------
// what the puzzles are made of. Every line in these three lists was checked against the King James text with a script.

/**
 * Manna: the words that can be the word of the day. Good, plain words that somebody who has never opened a Bible would
 * know too, each of them in at least one verse that reads well by itself.
 */
export const WORDS: readonly string[] = `
abide agree alike alive alone aloud angel apple arise armed arrow awake babes baker beard beast birds birth bless blind boast bones brass bread bride
bring broad brook build built cakes camel carry catch cease cedar chaff chain cheer chief child clean clear cloth cloud coals coats coral cords couch
count cover craft cross crown daily dance deeds depth doors doubt doves dream dress dried drink drive dwell eagle early earth eight elder empty enjoy
enter equal exalt faces faint faith feast fetch field fifty flame flock flood floor flour force forty found foxes fresh frogs frost fruit gates gifts
glass glean glory goats grace grain grant grape grass great green greet guard guide hands happy harps heads heart heavy hedge herbs herds hills honey
horns horse hours house isles ivory jewel judge kings kneel knees knock known lambs lamps large laugh learn least leave light linen lions lodge lofty
lowly loved maker manna marry mercy merry midst minds mirth mites money month moved mount mouth mules myrrh names nests night noise north nurse offer
often olive owner paper paths peace pearl pence penny piece pipes place plain plant pools porch pound power press price pride prize psalm queen quiet
rabbi raise raven reach ready realm reign renew rider right risen river robes rocks roots round royal ruler saint saved seeds serve seven shade shake
sharp sheaf sheep shine ships shoes shore short shout sight signs skill sleep slept small smell smoke songs souls sound south sower space speak speed
spice staff stall stand stars steps stick still stone stood store stork storm straw sweep sweet table taste teach tears teeth tenth tents thank thick
think third thorn three times token touch towel tower trees tribe truly trust truth twice uncle unity upper value vines visit voice wages walls watch
water waves weary weeks weigh wells wheat wheel white whole widow winds wings wiser woman women words world write wrote years yield young youth
`.trim().split(/\s+/);
/** Easy and hard ones among them: a bot played each of them nine hundred times by the rules of the game. */
const EASY_WORDS = new Set(
  `agree alive alone angel arise bread bring build chief child clean clear count dance dream drink early earth faith field force fresh fruit glory grace
  grant great hands heart horse hours house large learn least leave month often peace place quiet raise reach ready saint seven short sleep slept south
  speak stand stone table teach thank think third three touch tribe trust truth uncle white whole woman words world write young`.split(/\s+/),
);
const HARD_WORDS = new Set(
  `aloud babes baker boast bones brook cakes camel catch chaff coals coats coral cords couch cover craft crown deeds doves dried equal exalt faces faint
  feast fifty flame flock flood foxes frogs gates glean grain grape greet harps hedge herbs herds hills isles ivory jewel kneel knees lambs lamps light
  linen lofty lowly maker merry minds mirth mites mules myrrh names nests offer paper pence penny pipes pools pound prize rabbi raven renew rider river
  robes roots ruler seeds shade shake sheaf sight skill songs souls sower spice staff stall stork sweep tents token unity upper vines wages walls watch
  waves weary weeks wells widow winds wings wiser yield`.split(/\s+/),
);

/**
 * Where the verses come from: chapters that are gentle on the whole. (Each verse is looked at too: see standsAlone.)
 */
export const CHAPTERS: Readonly<Record<string, readonly number[]>> = {
  Genesis: [1, 2, 3, 5, 6, 7, 8, 9, 11, 12, 13, 15, 16, 17, 18, 21, 22, 24, 25, 26, 27, 28, 29, 31, 32, 33, 35, 37, 40, 41, 42, 43, 44, 45, 46, 47, 48, 50],
  Exodus: [1, 2, 3, 4, 5, 6, 7, 8, 10, 12, 13, 14, 15, 16, 17, 18, 19, 20, 23, 24, 25, 26, 28, 30, 31, 33, 34, 35, 40], Leviticus: [11, 19, 23, 25],
  Numbers: [6, 8, 9, 10, 11, 13, 14, 17, 20, 22, 24, 27], Deuteronomy: [1, 4, 5, 6, 7, 8, 10, 11, 14, 16, 24, 26, 30, 31, 32, 33, 34],
  Joshua: [1, 2, 3, 4, 5, 6, 9, 14, 22, 23, 24], Judges: [4, 5, 6, 7, 13, 14, 16], Ruth: [1, 2, 4],
  '1 Samuel': [1, 2, 3, 6, 8, 9, 10, 12, 14, 16, 17, 18, 20, 21, 24, 25, 26], '2 Samuel': [5, 6, 7, 9, 17, 19, 22, 23, 24],
  '1 Kings': [3, 4, 5, 6, 7, 8, 9, 10, 12, 17, 18, 19], '2 Kings': [2, 4, 5, 6, 7, 12, 20, 22], '1 Chronicles': [11, 15, 16, 17, 22, 28, 29],
  '2 Chronicles': [1, 5, 6, 7, 9, 15, 17, 20, 24, 26, 29, 30, 31], Ezra: [1, 3, 5, 6, 7], Nehemiah: [1, 2, 4, 5, 6, 8, 9, 12],
  Esther: [1, 2, 4, 5, 6, 8], Job: [1, 5, 11, 12, 22, 23, 28, 29, 33, 36, 37, 38, 39, 40, 41, 42],
  Psalms: [1, 3, 4, 5, 8, 9, 15, 16, 18, 19, 20, 21, 23, 24, 25, 27, 28, 29, 30, 31, 32, 33, 34, 36, 37, 40, 42, 43, 45, 46, 47, 48, 50, 51, 57, 61, 62, 63, 65, 66, 67, 68, 71, 72, 73, 75, 77, 78, 80, 81, 84, 85, 86, 87, 89, 90, 91, 92, 93, 95, 96, 97, 98, 99, 100, 101, 102, 103, 104, 105, 107, 108, 111, 112, 113, 114, 115, 116, 117, 118, 119, 121, 122, 123, 124, 125, 126, 127, 128, 130, 131, 132, 133, 134, 135, 136, 138, 139, 142, 143, 144, 145, 146, 147, 148, 149, 150],
  Proverbs: [1, 2, 3, 4, 6, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31],
  Ecclesiastes: [1, 2, 3, 4, 5, 7, 8, 9, 10, 11, 12], 'Song of Solomon': [2],
  Isaiah: [2, 6, 9, 11, 12, 25, 26, 28, 29, 30, 32, 33, 35, 38, 39, 40, 41, 42, 43, 44, 45, 46, 48, 49, 50, 51, 52, 54, 55, 58, 60, 61, 62, 64, 65, 66],
  Jeremiah: [1, 10, 17, 18, 24, 27, 29, 30, 31, 32, 33, 36, 38], Lamentations: [3], Ezekiel: [1, 3, 34, 36, 37, 47], Daniel: [1, 2, 3, 4, 5, 6],
  Hosea: [6, 11, 14], Joel: [2], Amos: [4, 5, 7, 9], Jonah: [1, 2, 3, 4], Micah: [4, 5, 6, 7], Nahum: [1], Habakkuk: [2, 3], Zephaniah: [3],
  Haggai: [1, 2], Zechariah: [2, 4, 5, 6, 8, 9, 10], Malachi: [3, 4],
  Matthew: [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 25, 28], Mark: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 16],
  Luke: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 21, 24],
  John: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 20, 21],
  Acts: [1, 2, 3, 4, 5, 6, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 23, 25, 26, 27, 28], Romans: [5, 8, 10, 11, 12, 13, 14, 15, 16],
  '1 Corinthians': [1, 2, 3, 9, 10, 12, 13, 14, 15, 16], '2 Corinthians': [1, 2, 3, 4, 5, 6, 7, 8, 9, 11, 12, 13], Galatians: [1, 2, 3, 4, 5, 6],
  Ephesians: [1, 2, 3, 4, 5, 6], Philippians: [1, 2, 3, 4], Colossians: [1, 2, 3, 4], '1 Thessalonians': [1, 2, 3, 4, 5],
  '2 Thessalonians': [1, 2, 3], '1 Timothy': [1, 2, 3, 4, 5, 6], '2 Timothy': [1, 2, 3, 4], Titus: [1, 2, 3], Philemon: [1],
  Hebrews: [1, 2, 3, 4, 6, 7, 8, 9, 10, 11, 12, 13], James: [1, 2, 3, 4, 5], '1 Peter': [1, 2, 3, 4, 5], '2 Peter': [1, 3], '1 John': [1, 2, 3, 4, 5],
  '2 John': [1], '3 John': [1], Revelation: [1, 2, 3, 4, 5, 7, 21, 22],
};
export type Place = { ref: string; cards: boolean; women: boolean };
/**
 * Short places in those chapters, four or five verses each with nothing dark in them, for cards and clues. They were cut by a
 * script that had the whole text before it. 12:13-15+ has a woman in it, and 12:18-20. is good for clues only: nothing
 * happens there that a card could be about, or it is teaching, which nobody makes up tall tales about.
 */
export const PLACES: readonly Place[] = `
Genesis | 1:6-10,11-17,19-22,23-26,27-31 2:1-8,18-20. 3:18-21+ 5:1-4+ 6:14-16,20-22 7:1-3,5-10+,12-14+,17-20 8:1-4,5-9+,10-16+ 9:7-10,12-14. 11:5-8 12:13-15+,18-20. 13:1-6+,14-18
   15:1-3.,5-10+,13-15 16:9-12+,13-16+ 17:1-5.,6-9.,15-18+ 18:1-5,6-9+,10-14+ 21:5-8+,17-20+,21-24+,26-30,31-34 22:14-16 24:1-4+,5-7+,8-11+,17-21+,27-30+,31-34,36-42+,44-46+,50-53+,54-59+,61-66+
   25:25-31+ 26:12-17,28-31 27:14-18+,19-22,23-28,30-32,35-37 28:1-4+,18-22 29:3-7+,8-10+,15-19+ 31:1-5.,11-14+,15-19+,23-25,32-35+,37-40+,41-43+,44-49,50-53. 32:1-4,9-10,16-19,20-23+,24-28.
   33:5-8+,9-12,14-17 35:1-4 37:9-11+,12-17 40:6-11+,12-15,16-18 41:1-5,6-9,15-21,22-26,32-35,37-42,44-47+,52-54 42:13-15 43:6-7.,9-15,19-23,25-29+ 44:10-12.,23-28+ 45:16-19+,20-22,24-27.
   46:2-5+,31-33 47:5-8.,24-28 48:1-6,8-12,13-15,17-20 50:6-9,21-23
Exodus | 1:17-22+ 2:7-10+ 3:1-2,10-13. 4:15-18,27-31 5:4-7.,10-14. 7:1-3,5-8,22-24 8:3-7,18-20,21-24 10:1-3.,4-6,11-13,14-15 12:1-5,14-16,17-20,37-40,41-43 13:6-9,10-12.,18-22
   14:1-4,6-9,13-16,17-19,21-24 15:1-2,10-13,17-20+,21-24+,26-27 16:4-7,9-11,13-19,21-23,24-28,29-32,33-36 17:11-12 18:1-3.,5-8+,9-11.,13-16,17-20.,21-23.,24-27. 19:1-4,5-8.,9-11,17-20,22-25.
   20:8-12. 23:8-11.,13-17.,28-32. 24:9-12,13-18 25:4-10,11-14,15-19,20-22.,23-26,27-31,32-34,35-40 26:1-4,5-8,17-21,22-27 28:4-8,10-14,16-20.,21-24,25-28,39-41 30:1-4,5-8,16-19,22-27,29-31,33-38.
   31:1-8,10-13,16-18 33:5-7,8-10,11-13,14-17.,18-23. 34:1-6,17-19,21-24,26-29+,31-35. 35:6-15,17-20,25-28+,30-35 40:1-5,11-15,16-21,22-26,30-34,35-38
Leviticus | 11:44-46. 19:18-19,30-34. 23:1-7,9-11.,21-24,31-35,39-44 25:1-5,10-12,13-17.,19-23.,24-28.,29-31.,32-35,47-50.,51-55
Numbers | 6:1-5+,22-27. 8:1-6,22-26 9:1-5,14-15,16-19,20-23 10:1-5,6-8.,11-14,30-34 11:5-9,16-17.,23-25,30-32 13:17-20,25-28 14:9-11,13-14,20-26 17:1-4,5-9 20:6-10,12-15,19-22
   22:13-16.,18-20,38-41 24:1-7 27:4-7.,17-20
Deuteronomy | 1:13-16.,20-26,30-33 4:6-7.,9-10.,32-33.,35-38.,39-41 5:15-16+,27-30. 6:2-5.,16-18.,22-25. 8:1-3,4-10,16-18. 10:1-5,7-9,11-15. 11:5-9+,10-16,18-21,22-24. 14:11-18+,22-26,27-29+
   16:7-9,13-15+,16-17. 24:9-14+,19-21+ 26:1-4,9-12+ 30:8-10.,11-14. 31:7-9.,10-13+,19-20.,22-26. 32:7-10.,11-13+,18-20.,44-46. 33:2-5,12-16 34:9-11
Joshua | 1:3-6,7-8,14-17+ 2:2-5+,6-8+,11-12.,14-16+,17-18+,20-24+ 3:1-4,5-8 4:1-6,7-8,9-12,14-18,19-24 5:10-12,14-15 6:4-6,7-9,10-13,14-16,19-20 9:5-8 14:1-3,7-10,12-14
   22:1-4,5-7.,9-11,13-16,24-25.,30-32 23:2-4.,5-8,9-12. 24:1-3.,4-6,13-14,20-24.,25-28
Judges | 4:18-20+ 5:5-7+ 6:36-38 7:4-5,6-8,9-12,15-17 13:8-10+,11-13.,20-21. 14:10-13+,14-15+ 16:3-5+,6-8.,11-12.,18-20+,26-29+
Ruth | 1:6-7+,12-13+,15-16.,18-22+ 2:1-4+,5-10+,16-19+,21-23+
1 Samuel | 1:22-23+,26-28+ 2:30-31.,35-36 3:1-5,6-9,10-12,15-21 6:5-7,10-13 8:4-7.,8-11 9:6-8,9-11+,17-19,21-23.,24-27 10:3-7,9-13,17-19,20-23,24-27 12:4-7.,12-16 14:7-10.,11-12.,25-27,40-42.
   16:10-13 17:3-6,14-19,22-23,29-32.,37-38,40-42,54-56 18:18-20+,22-24 20:10-12.,17-20,21-24,25-28 21:2-4+,5-7+,13-15 24:1-3,6-7 25:4-7,8-10,14-16+
2 Samuel | 5:2-7,9-12 6:10-12,14-16+ 7:2-6,7-8,15-19,20-22.,24-27,28-29. 9:1-3,9-13 17:12-13,18-20+,21-22 19:24-25,38-41 22:13-17,25-28.,30-34 23:1-6,13-16 24:2-4,18-20
1 Kings | 3:5-7,8-10.,12-14. 4:21-24,25-28 5:5-6,7-9,10-14,15-18 6:4-6,7-11,13-16,21-24,25-29,30-33,34-38 7:8-10+,11-14+,15-19,21-24,25-27,28-30,31-33.,34-37,38-42,43-49,50-51
   8:1-4,6-8,9-11,13-18,20-24,25-27,29-31,39-43,51-53,54-57,59-61,65-66 9:1-3,5-8 10:1-5+,6-8.,10-12+,13-16+,17-20,21-24,25-27,28-29 12:3-6,7-9,11-14.,19-21 17:7-11+,13-17+,22-24+
   18:6-8.,20-22,41-45 19:5-9,18-20+
2 Kings | 2:4-7,9-11,15-16 4:6-8+,9-12+,30-31.,41-44 5:12-13,15-16.,18-20,21-23,24-26 6:1-4.,6-9,10-12,13-17,19-20,27-29+ 7:1-2,5-6,11-15,18-19 12:4-6,7-9,10-12,13-15 20:4-6,7-10,12-14,19-21
   22:6-9
1 Chronicles | 11:2-5.,7-10,15-18 15:13-16,27-29+ 16:30-34,41-43. 17:1-5,6-7,11-14,15-20,22-27 22:2-4,10-12,14-16,17-19 28:1-2,4-6,8-9.,10-13,14-17,18-21 29:1-2,3-5,9-11.,12-15.,16-20,22-27
2 Chronicles | 1:1-5,7-10.,12-14,15-17 5:1-2,3-5,7-10,11-14 6:2-8,10-14,15-18,20-21,29-31,32-33,40-42 7:2-3,8-11,18-21. 9:1-4+,5-7.,9-11+,12-15+,16-19,20-23,24-27 15:1-5. 17:1-5 20:2-5
   24:1-6+,8-11,12-13 26:17-18. 29:1-5+ 30:1-3,4-7,11-14,18-21,25-27. 31:4-9,19-21
Ezra | 1:1-3 3:9-11 5:9-11,13-15,16-17 6:4-6 7:7-9,11-15,18-22,24-25,27-28
Nehemiah | 1:9-11 2:3-5,6-8+ 4:8-10,22-23 5:2-4+,10-12,13-14,15-16 6:2-5,7-8. 8:1-3+,10-12,13-16 9:10-12,14-16,18-20,24-25,30-31 12:37-38,45-47
Esther | 1:5-9+ 2:8-9+,10-13+,15-16+ 5:1-2+,3-6+,7-9+,10-12+ 6:1-3,7-9 8:14-15
Job | 5:4-10 11:15-18. 12:5-9,10-16. 22:24-30 23:1-7.,8-14 28:4-9,10-15,16-21.,23-27. 29:4-11,19-24 33:1-6.,11-17 36:1-5.,24-33 37:2-6.,7-12.,13-18 38:4-7.,24-28,36-40. 39:8-15. 40:20-23
   41:1-6.,15-21,30-34 42:1-6.,13-16+
Psalms | 1:2-4 8:3-9 16:5-8. 18:12-16,24-27.,29-33. 19:1-8. 20:4-9. 21:1-7. 25:12-17 27:4-5 28:6-9. 29:1-6.,7-11. 31:2-5 32:6-9 33:6-9.,11-16. 34:7-12. 36:7-10 37:2-5.,23-26. 40:3-5.,7-11.
   42:1-5,6-8. 43:3-5. 45:8-13+ 46:1-5. 47:3-7. 48:1-10+ 50:1-4.,20-23. 57:7-11. 61:4-8. 63:2-8 65:9-13 66:6-10 67:1-7. 68:3-11.,13-17+,24-29.,31-34. 71:14-18.,19-23. 72:3-8,10-13.,15-20
   77:2-8.,10-15. 78:1-8.,10-16,22-26,67-72 81:1-6,7-11. 84:3-9+ 85:6-13. 86:4-12. 87:1-7. 89:1-5,6-9.,15-21,33-37. 92:1-5,12-15 93:1-5. 95:1-10 98:3-9. 100:1-5. 101:5-7. 102:16-19.,21-25.
   103:13-18.,19-22. 104:1-6,12-19+,21-28 105:8-15.,37-43 107:29-33.,35-38 108:1-7.,8-11. 111:1-5. 115:5-11.,12-16. 118:1-6.,13-16.,19-26
   119:14-19.,23-28.,32-36.,47-51.,54-60.,67-74.,85-91.,122-127.,140-144.,150-154.,170-174. 121:1-5 123:1-3. 128:1-6+ 130:4-7. 132:1-8,9-17. 133:1-3 135:1-7,11-14.,16-21. 136:1-9.,11-16.,19-23.
   139:14-18 144:12-15. 145:1-5.,9-18. 147:10-18 149:1-5 150:1-6.
Proverbs | 2:1-7. 3:1-6.,8-14.,15-19. 4:1-6.,7-13. 6:1-11+,19-23. 8:8-12.,14-19.,21-26.,27-35 15:30-33. 18:14-19. 20:4-7.,11-17+ 22:16-22. 23:1-5,22-26.,33-35. 24:12-14.,25-30. 25:1-4.,11-16
   27:7-10.,15-19+,23-27+ 31:22-29+
Ecclesiastes | 1:3-7.,8-13.,15-17. 3:9-15. 5:18-20. 7:10-14. 8:15-17 9:13-16. 12:9-11.
Song of Solomon | 2:1-6+,7-14+
Isaiah | 2:1-3,5-7,9-17 6:8-13. 11:1-3.,6-8 25:9-10. 26:1-7,15-18. 28:4-5,23-29 29:3-4.,6-8+,10-13.,15-17. 30:10-12. 32:2-4 35:1-3. 38:4-9,11-13,19-22. 39:1-3 40:10-13,18-22,24-26.,28-31.
   41:8-10.,13-16.,17-22,25-28. 42:8-12.,18-21. 43:1-3.,4-7.,8-10.,11-13.,15-22 44:3-7,13-15,26-28 45:4-6.,8-12.,14-15.,20-23. 46:4-6.,9-13. 48:1-4,10-14.,15-18. 49:7-8.,11-14. 51:2-3.
   52:3-6.,7-10.,12-15. 54:5-7.,10-13. 55:1-3,4-6.,8-11,12-13 58:2-3.,11-14 60:13-14. 61:10-11+ 62:9-12. 65:16-18.
Jeremiah | 1:11-13.,18-19 10:12-14.,16-19.,21-23. 17:6-8+,14-16.,19-22,23-25 18:1-6. 24:6-7. 27:6-7,11-12.,16-19,21-22. 29:8-10. 30:7-9.,11-13. 31:7-8.,31-33.,35-39 32:9-11,13-17.,19-20.,38-41.
   33:12-14.,22-25 36:1-2,4-6,17-23 38:11-12.,17-18,20-23+
Lamentations | 3:19-29.
Ezekiel | 1:3-5,6-10,11-13.,14-17.,19-21.,23-26 3:4-7.,8-10.,12-14. 34:5-10,11-15.,19-24 36:8-11.,12-14. 37:1-5.,14-17.,18-20.,25-27. 47:1-3,5-8,9-10,11-13,20-23.
Daniel | 2:1-4,5-8,19-21.,26-30,36-39,40-41.,45-47,48-49 3:1-3,5-7.,9-11.,14-15,16-18.,26-27,28-30 4:1-4.,6-11,15-18,20-22,24-26,28-32,33-36 5:8-12.,14-18,24-29 6:1-4,5-7,8-11,14-16,17-19,21-25+
Hosea | 6:2-4. 11:3-5. 14:5-7.
Joel | 2:23-25.
Amos | 4:1-3.,6-8 7:1-4.,5-8.,13-16.
Jonah | 1:11-13. 2:3-7+ 4:5-6
Micah | 4:1-2.,5-8.,11-13. 5:2-5. 7:11-16.
Habakkuk | 2:1-4. 3:17-19.
Haggai | 1:1-4,5-9,10-12+,13-15 2:1-5+,6-11,18-21
Zechariah | 2:1-5+,10-12. 4:1-6,8-14 5:5-7.,9-11+ 6:1-5,6-7.,11-13 8:3-6+,7-9,10-12.,18-22. 9:14-17+ 10:6-10.
Malachi | 3:1-2.,16-17.
Matthew | 2:3-7,8-12+ 3:8-12,13-17 4:17-23 5:5-10.,12-16,18-20.,33-36 6:1-4.,5-6.,8-12.,14-18.,25-31 7:3-9 8:7-11,13-15+,17-21 9:21-23+,28-31.,35-38. 10:9-14,24-26.,29-33,35-39.,40-42
   11:6-11+,25-30. 12:1-6,32-33.,46-50+ 13:1-6,7-12.,13-18.,33-37+,42-48,50-54.,55-58+ 14:6-9+,11-15+,16-20,21-25+,31-36 15:5-8.,10-16.,23-28+,33-36 16:1-3,5-9,24-27. 17:1-5,19-22,24-27
   18:1-5.,10-13,18-20.,22-26+,27-29 19:13-17.,19-21.,23-27.,28-30+ 20:1-5,6-9,10-14,20-22+,23-24,26-29. 21:10-12,16-19,20-23,24-30,33-34 22:8-12,14-17.,19-23 25:12-16,17-21,22-24,27-29,31-35
   28:1-3+,11-14,16-20.
Mark | 1:7-12,15-19,20-22,28-31.,35-38.,43-45 2:1-3,11-14,22-28 3:7-9.,31-35+ 4:1-6,7-11,16-18.,20-24,25-29+,30-37 5:19-22,41-43+ 6:1-6+,20-22+,23-26+,30-33,34-37,38-42,43-48,51-56 7:4-6,11-18.
   8:1-7,9-13.,14-18,19-23,24-30,34-37. 9:2-5,11-14.,27-30.,33-37 10:13-18,20-23.,24-27.,28-31+,35-41,43-46,49-52 11:1-4,5-8,10-13,14-16.,19-23,24-28.,29-33. 12:1-3,10-14,15-18.,28-32.,41-44+
   16:1-5+,11-15.
Luke | 1:16-19+,32-35+,45-51.,52-58+,60-65+,66-70 2:1-5+,6-8+,13-15.,17-20.,27-31,36-39+,40-47+,49-52. 3:8-13,15-18 4:9-12,14-17,29-32,37-40+ 5:1-4,5-8,9-11.,14-17,18-19.,25-29
   6:1-4,5-8,38-41.,42-44,46-49 7:4-7,8-11,16-20.,23-27,28-31.,40-46+ 8:3-7+,13-15.,16-19+,20-23+,39-41 9:2-6,8-11.,12-14,15-21,23-25.,28-32,33-37,39-41.,43-48,50-55.,57-59
   10:1-5,20-22.,23-29,31-35,37-42+ 11:1-3.,36-38,52-54. 12:1-2.,6-10,11-15.,16-19,21-25,26-32,36-38,40-44,49-53+,54-57. 13:9-14+,18-22+,23-25 14:1-4,10-12,13-17,18-20.,22-25,32-35. 15:3-6
   16:4-7,8-12. 17:5-7,9-11.,13-18,19-26,30-37+ 18:14-19,25-31+,34-37.,40-43. 19:1-6,8-13,15-21,23-26,28-31,32-39 21:5-8,25-28,29-33,36-38 24:1-4,8-12+,13-19,21-24.,26-30,31-38,40-45,48-53
John | 1:24-28,34-39,40-43,49-51 2:1-5+,7-9 3:7-13.,21-23.,26-29,30-35. 4:1-8+,10-14+,15-21+,23-27.,28-34+,35-38.,39-43.,44-46,50-54 5:2-5,6-9,19-20.,31-36.,37-43.,44-47.
   6:5-9,10-13,14-18,21-26,28-32,33-40.,42-48.,59-62.,64-69. 7:3-6.,16-18.,29-34.,39-43.,44-48. 8:17-20,25-30. 9:4-8,9-15.,26-30. 10:11-15,16-18.,36-42. 11:9-12,27-30+,46-49.
   12:2-5+,18-23.,26-30.,36-43.,47-50. 13:3-7,8-12,13-18,19-24.,28-32.,34-38. 14:1-6.,7-10.,11-17.,18-22.,23-26.,28-31. 15:1-5.,6-10.,11-17. 16:3-5.,12-16.,17-19.,23-27.
   17:3-7.,8-13.,16-21.,22-26. 20:1-4+,16-18.,24-26,27-31 21:15-18
Acts | 1:1-4,5-8.,9-12,13-17+ 2:1-4,32-35.,39-43,44-47 3:3-8,9-13,16-18.,20-22 4:3-9,11-14.,15-20.,22-24,28-31,32-37 5:11-15.,38-40. 6:1-3+ 8:8-12.,13-19. 9:2-5+,7-12,16-20,34-36.,40-43+
   10:1-3.,5-12,15-21,23-27.,29-32,33-37 11:4-6,9-14,15-17.,20-23. 12:8-10,12-16+,20-22 13:7-9.,16-18,20-26,31-33 14:15-17. 15:8-11.,25-28.,30-35. 16:13-16+,30-35 17:14-16,23-25.,27-30
   18:20-23.,25-27 19:1-4.,5-8,35-41. 20:22-25.,29-32,33-36 21:5-8+,14-18,22-24. 23:10-11,22-26,31-34 25:20-23. 26:12-16 27:11-13,14-19+,20-24,25-29,31-34+,36-40 28:1-3,20-23
Romans | 8:16-19.,25-28.,29-33. 10:1-6.,13-18. 11:4-8.,21-24. 12:2-5.,6-8. 13:6-8. 14:1-6. 15:4-7.,13-15.,28-33.
1 Corinthians | 2:4-7.,9-13. 3:4-9.,10-16. 9:1-6+,7-10.,11-14.,16-19.,21-27. 10:1-5.,11-13.,22-27. 12:14-19.,20-25.,26-31. 13:1-4.,7-13. 14:1-5.,6-7.,9-12.,13-16.,17-21.,26-29.,30-34.,36-40.
   15:4-9.,43-49. 16:1-8.,10-13.,19-24.
2 Corinthians | 1:5-8.,11-16.,18-24. 2:12-14. 3:1-5.,10-14.,15-18. 4:1-5.,13-15. 5:4-9.,17-20. 6:2-7. 7:12-13. 8:1-5.,6-9.,10-15.,16-21.,22-24. 9:5-7.,8-11.,12-15. 11:4-7.,8-13.,28-33.
   12:1-5.,12-15.,16-19.
Galatians | 1:17-22. 3:15-18.,23-27. 4:17-21. 6:1-6.
Ephesians | 1:1-6.,8-12.,13-19. 2:6-10.,17-22. 3:2-5.,9-13.,14-21. 4:2-7.,9-16. 5:19-24.,25-28. 6:6-10.,18-24.
Philippians | 1:10-14.,16-19.,25-27. 2:18-23.,24-26. 3:12-17. 4:6-8.,9-12.,13-17.,19-23.
Colossians | 1:8-12.,15-17. 2:2-4.,16-19. 3:13-16.,17-20. 4:1-6.,7-10.
1 Thessalonians | 2:9-13. 3:6-10.,11-13. 5:11-14.,23-28.
2 Thessalonians | 1:1-4.,10-12. 2:13-17. 3:4-9.,10-13.
1 Timothy | 1:11-14. 2:1-6. 3:1-5.,12-15. 4:2-9.,11-16. 5:1-5.,7-11.,16-19. 6:1-3.,17-19.
2 Timothy | 2:1-7. 3:1-5.,14-17. 4:4-8.
Titus | 1:1-6. 2:3-7. 3:4-8.
Hebrews | 1:4-8. 2:3-6.,7-8. 3:1-6.,7-10. 4:4-11. 6:9-15. 7:11-14.,15-22. 8:4-6.,7-9.,10-11. 9:1-6. 10:35-39. 12:25-29. 13:5-10.,17-19.,21-25.
James | 1:1-10.,21-25. 2:21-24. 3:2-5. 4:13-15. 5:16-19.
1 Peter | 1:8-12. 2:6-8. 3:1-5. 4:9-13. 5:1-4.,5-7.,9-14.
2 Peter | 1:1-3.,10-14.,15-18.,19-21. 3:11-15.
1 John | 1:1-4. 2:5-7.,23-27. 3:22-24. 4:4-9.,11-16. 5:1-5.,11-15.
2 John | 1:1-6.
3 John | 1:1-6.,8-10.,12-14.
Revelation | 2:3-5.,17-19 3:4-8.,10-12.,13-16.,19-22. 4:1-4,5-7,8-11 5:1-3,13-14. 7:11-13.,15-17 21:1-3.,5-7,10-13+,14-17,18-20.,21-26 22:1-2+,4-7,8-14,19-21.
`.trim().replace(/\n {2,}/g, ' ').split('\n').flatMap(row => {
  const [book, chapters] = row.split(' | ');
  return chapters.split(/\s+/).flatMap(one => {
    const [chapter, verses] = one.split(':');
    return verses.split(',').map(v => ({ ref: `${book === 'Psalms' ? 'Psalm' : book} ${chapter}:${v.replace(/[+.]$/, '')}`, cards: !v.endsWith('.'), women: v.endsWith('+') }));
  });
});

export type Level = { level?: 1 | 3 };
/** How well known something in the lists below is: 1 by nearly everybody, 3 by few. In between it is left out. */
const levelOf = (v = ''): Level => (v === '1' ? { level: 1 } : v === '3' ? { level: 3 } : {});

export type Person = Level & { name: string; woman: boolean; refs: string[]; was: string; also: string[] };
/**
 * Who Am I?: name | m or f | where their story is (one of these is picked) | "... was" | other names | level. In the order of
 * the Bible, because the wrong names are taken from near by. Left out on purpose: Jesus, his mother and Joseph (nobody makes
 * jokes in their name), and people whose story is mostly a cruel one.
 */
export const PEOPLE: readonly Person[] = `
Adam | m | Genesis 2:15-20 | the first man, who gave every animal its name |  | 1
Eve | f | Genesis 3:1-6 | the first woman, the mother of all living |  | 1
Enoch | m | Genesis 5:21-24 | the man who walked with God until God took him
Methuselah | m | Genesis 5:21-29 | the oldest man in the Bible, who lived 969 years
Noah | m | Genesis 6:14-22; Genesis 8:6-12 | the man who built the ark |  | 1
Nimrod | m | Genesis 10:8-12 | a mighty hunter, and a builder of cities |  | 3
Abraham | m | Genesis 12:1-7; Genesis 18:1-8 | the father of many nations, who left home when God called | Abram | 1
Sarah | f | Genesis 18:12-15 | the wife of Abraham, who laughed when a son was promised | Sarai
Hagar | f | Genesis 16:7-14 | the maid who met an angel by a fountain in the wilderness
Ishmael | m | Genesis 21:17-21 | a son of Abraham, who grew up in the wilderness and became an archer
Lot | m | Genesis 13:5-12 | the nephew of Abraham, who chose the plain of Jordan to live in
Melchizedek | m | Genesis 14:18-20 | the king of Salem, who brought Abram bread and wine and blessed him |  | 3
Isaac | m | Genesis 26:18-25 | the son of Abraham who dug his father\u2019s wells again
Rebekah | f | Genesis 24:17-25 | the girl at the well who gave water to ten camels, and became Isaac\u2019s wife
Laban | m | Genesis 29:10-20 | the brother of Rebekah, who had Jacob work for him |  | 3
Jacob | m | Genesis 28:10-17; Genesis 33:1-11 | the son of Isaac who dreamed of a ladder up to heaven | Israel | 1
Esau | m | Genesis 25:27-34; Genesis 33:1-9 | the twin of Jacob, a hunter who sold his birthright for a meal
Rachel | f | Genesis 29:6-12 | the shepherd girl Jacob met beside a well
Joseph | m | Genesis 37:3-10; Genesis 41:37-43; Genesis 45:3-8 | the son of Jacob who had a coat of many colours and came to rule in Egypt |  | 1
Benjamin | m | Genesis 44:1-12 | the youngest brother of Joseph, in whose sack the silver cup was found
Jochebed | f | Exodus 2:1-9 | the mother of Moses, who hid him in a little ark by the river |  | 3
Pharaoh\u2019s daughter | f | Exodus 2:5-10 | the princess who found a baby in the river
Miriam | f | Exodus 15:19-21 | the sister of Moses and Aaron, who led the women with timbrels and dances
Moses | m | Exodus 3:1-6; Exodus 4:10-16; Exodus 17:1-6; Exodus 34:29-35 | the man God sent to lead Israel out of Egypt |  | 1
Zipporah | f | Exodus 2:16-21 | a daughter of the priest of Midian, who became the wife of Moses |  | 3
Aaron | m | Exodus 4:27-31; Numbers 17:5-9 | the brother of Moses, who spoke for him and served as a priest
Jethro | m | Exodus 18:14-22 | the father in law of Moses, who told him to share the work |  | 3
Hur | m | Exodus 17:9-13 | the man who helped Aaron hold up the hands of Moses |  | 3
Bezaleel | m | Exodus 35:30-35 | the craftsman God gave the skill to make the beautiful things of the tabernacle |  | 3
Caleb | m | Numbers 13:26-31; Joshua 14:7-12 | the spy who was sure that Israel could take the land
Balaam | m | Numbers 22:23-31 | the prophet whose donkey talked back to him
Joshua | m | Joshua 1:1-7; Joshua 4:1-8 | the leader after Moses, who took Israel across the Jordan |  | 1
Rahab | f | Joshua 2:3-7; Joshua 2:15-21 | the woman of Jericho who hid two spies on her roof
Achsah | f | Joshua 15:16-19 | the daughter of Caleb, who asked her father for springs of water |  | 3
Deborah | f | Judges 4:4-9 | a prophetess who judged Israel under a palm tree
Barak | m | Judges 4:6-10 | the captain who would only go to battle if Deborah came too |  | 3
Gideon | m | Judges 6:11-16; Judges 6:36-40; Judges 7:2-7 | the man who put out a fleece and won with only three hundred men | Jerubbaal
Manoah | m | Judges 13:15-21 | the father of Samson, who offered an angel a meal |  | 3
Samson | m | Judges 14:5-9; Judges 14:10-14 | a very strong man, whose hair was never to be cut |  | 1
Delilah | f | Judges 16:6-14 | the woman who found out the secret of Samson\u2019s strength |  | 1
Naomi | f | Ruth 1:19-22; Ruth 4:13-17 | the mother in law of Ruth, who came home to Bethlehem | Mara
Ruth | f | Ruth 1:14-18; Ruth 2:2-10 | the widow from Moab who would not leave her mother in law
Orpah | f | Ruth 1:8-15 | the daughter in law who kissed Naomi and went back home |  | 3
Boaz | m | Ruth 2:4-9 | the man of Bethlehem who was kind to Ruth in his field, and married her
Hannah | f | 1 Samuel 1:10-17; 1 Samuel 2:18-20 | the mother of Samuel, who prayed for a child
Eli | m | 1 Samuel 3:2-9 | the old priest who taught Samuel how to answer God
Samuel | m | 1 Samuel 3:3-10 | the boy who heard God call in the night, and became a prophet
Saul | m | 1 Samuel 10:20-24 | the first king of Israel, who was a head taller than everybody
Jesse | m | 1 Samuel 16:6-12 | the father of David, who had eight sons
Goliath | m | 1 Samuel 17:4-10 | the very tall champion from Gath who faced David |  | 1
David | m | 1 Samuel 17:37-40; 2 Samuel 6:12-15 | the shepherd boy who became king of Israel |  | 1
Jonathan | m | 1 Samuel 18:1-4; 1 Samuel 20:35-42 | the son of King Saul who was David\u2019s dearest friend
Michal | f | 1 Samuel 19:12-16 | the daughter of Saul who helped David get away through a window
Abigail | f | 1 Samuel 25:18-20 | the wise woman who met David with two hundred loaves |  | 3
Obed-edom | m | 2 Samuel 6:10-12 | the man whose house was blessed while the ark of God stayed there |  | 3
Mephibosheth | m | 2 Samuel 9:6-13 | the son of Jonathan who ate at King David\u2019s table |  | 3
Nathan | m | 2 Samuel 12:1-7 | the prophet who told King David a story about a little lamb
Barzillai | m | 2 Samuel 19:31-38 | the old man who fed King David and would not move to the palace |  | 3
Araunah | m | 2 Samuel 24:20-24 | the man who offered David his threshing floor and his oxen for nothing |  | 3
Jabez | m | 1 Chronicles 4:9-10 | the man who asked God to bless him and make his land bigger |  | 3
Asaph | m | 1 Chronicles 16:4-7 | the chief singer who played the cymbals before the ark |  | 3
Solomon | m | 1 Kings 3:5-12; 1 Kings 4:29-34 | the wise king who built the temple in Jerusalem |  | 1
Hiram | m | 1 Kings 5:5-10 | the king of Tyre who sent cedar trees for the temple |  | 3
Queen of Sheba | f | 1 Kings 10:1-9 | the queen who came to test Solomon with hard questions
Obadiah | m | 1 Kings 18:3-8 | the governor of Ahab\u2019s house, who hid a hundred prophets in caves |  | 3
Elijah | m | 1 Kings 17:2-6; 1 Kings 19:4-8; 1 Kings 19:9-13; 2 Kings 2:8-12 | the prophet who was fed by ravens
Widow of Zarephath | f | 1 Kings 17:10-16 | the widow whose barrel of meal never ran out |  | 3
Elisha | m | 1 Kings 19:19-21; 2 Kings 2:9-14; 2 Kings 6:1-7 | the prophet who took up the mantle of Elijah
Woman of Shunem | f | 2 Kings 4:8-13 | the woman who made a little room for Elisha |  | 3
Naaman | m | 2 Kings 5:9-15 | the captain who washed in the Jordan seven times and was made well
Naaman\u2019s little maid | f | 2 Kings 5:1-5 | the girl who said where her master could be made well |  | 3
Joash | m | 2 Chronicles 24:1-10 | the boy who became king of Judah when he was seven | Jehoash | 3
Jehoshaphat | m | 2 Chronicles 20:17-22 | the king of Judah who sent singers out ahead of the army |  | 3
Uzziah | m | 2 Chronicles 26:3-10 | the king who began to reign at sixteen, and who loved farming |  | 3
Hezekiah | m | 2 Kings 20:2-11 | the king of Judah who prayed and was given fifteen more years
Isaiah | m | Isaiah 6:1-8 | the prophet who said, Here am I; send me | Esaias
Josiah | m | 2 Kings 22:1-8 | the boy who became king of Judah when he was eight
Hilkiah | m | 2 Kings 22:4-10 | the high priest who found the book of the law |  | 3
Huldah | f | 2 Kings 22:12-15 | the prophetess King Josiah sent to for an answer from God |  | 3
Jeremiah | m | Jeremiah 1:4-10; Jeremiah 18:1-6 | the prophet who said that he was too young to speak
Baruch | m | Jeremiah 36:4-10 | the scribe who wrote down the words of Jeremiah |  | 3
Ebedmelech | m | Jeremiah 38:7-13 | the man who pulled Jeremiah out of a muddy dungeon with cords and old rags |  | 3
Ezekiel | m | Ezekiel 37:1-7 | the prophet who saw a valley full of dry bones come together
Ezra | m | Nehemiah 8:1-6 | the scribe who read the law aloud to all the people
Nehemiah | m | Nehemiah 2:1-6; Nehemiah 2:11-18 | the king\u2019s cupbearer who rebuilt the wall of Jerusalem
Zerubbabel | m | Ezra 3:8-12 | the leader who began to build the temple again |  | 3
Haggai | m | Haggai 1:3-9 | the prophet who told the people to build the house of the Lord |  | 3
Vashti | f | Esther 1:9-12 | the queen who would not come when the king sent for her |  | 3
Esther | f | Esther 5:1-8 | the queen who spoke up for her people | Hadassah
Mordecai | m | Esther 6:6-11 | the cousin of Esther, who was led through the city on the king\u2019s horse
Ahasuerus | m | Esther 6:1-6 | the king who could not sleep, and had a book read to him
Job | m | Job 42:10-16 | the man who lost everything, and was given twice as much |  | 1
Daniel | m | Daniel 1:8-16; Daniel 6:16-23 | the man God kept safe in a den of lions | Belteshazzar | 1
Shadrach | m | Daniel 3:24-28 | one of three friends who walked through a fire without being hurt
Nebuchadnezzar | m | Daniel 3:24-28; Daniel 4:29-34 | the king of Babylon who looked into a furnace and saw four men walking
Darius | m | Daniel 6:16-23 | the king who lay awake all night worrying about Daniel
Amos | m | Amos 7:12-15 | the herdsman and fruit gatherer God sent to be a prophet
Jonah | m | Jonah 1:1-6; Jonah 1:11-17; Jonah 4:5-11 | the prophet who spent three days inside a great fish | Jonas | 1
Zacharias | m | Luke 1:11-20; Luke 1:59-64 | the priest who could not speak until his son was named John
Elisabeth | f | Luke 1:39-45; Luke 1:57-63 | the mother of John the Baptist
Simeon | m | Luke 2:25-32 | the man in the temple who took the baby Jesus up in his arms
Anna | f | Luke 2:36-38 | the prophetess who stayed in the temple night and day
John the Baptist | m | Matthew 3:1-6; Luke 3:9-16 | the preacher who ate locusts and wild honey and baptized people in the Jordan |  | 1
Peter | m | Matthew 14:25-32; Matthew 17:24-27; Luke 5:3-10; Acts 12:5-11; John 21:3-11 | the fisherman who walked on the water to Jesus | Simon, Cephas | 1
Andrew | m | John 1:37-42; John 6:5-11 | the brother of Peter, who brought him to Jesus
James | m | Mark 10:35-41; Matthew 4:18-22 | a fisherman, the son of Zebedee and the brother of John
John | m | Acts 3:1-8 | a fisherman, the son of Zebedee and the brother of James
Philip | m | John 1:43-46; John 6:5-7 | the disciple who told Nathanael to come and see
Nathanael | m | John 1:45-51 | the man Jesus had seen under a fig tree | Bartholomew
Matthew | m | Matthew 9:9-13 | the tax collector who got up and followed Jesus | Levi
Nicodemus | m | John 3:1-10 | the ruler who came to see Jesus at night
Woman of Samaria | f | John 4:6-15; John 4:25-30 | the woman Jesus asked for a drink of water
Zacchaeus | m | Luke 19:1-9 | the short tax collector who climbed a tree to see Jesus |  | 1
Bartimaeus | m | Mark 10:46-52 | the blind man who called out to Jesus and was given his sight
Widow with two mites | f | Mark 12:41-44 | the poor widow who gave her last two coins
Martha | f | Luke 10:38-42 | the sister of Mary and Lazarus, who was busy with all the serving
Mary of Bethany | f | Luke 10:38-42; John 12:1-7 | the sister of Martha, who sat down to listen to Jesus
Thomas | m | John 20:24-29 | the disciple who would not believe until he had seen Jesus for himself | Didymus | 1
Mary Magdalene | f | John 20:11-18 | the woman who saw Jesus on Easter morning and took him for the gardener |  | 1
Joanna | f | Luke 24:1-10 | one of the women who found the stone rolled away |  | 3
Cleopas | m | Luke 24:13-19 | one of the two friends who walked to Emmaus with Jesus and did not know him |  | 3
Matthias | m | Acts 1:21-26 | the man chosen to make the apostles twelve again |  | 3
Gamaliel | m | Acts 5:34-39 | the teacher who told the council to leave the apostles alone |  | 3
Man of Ethiopia | m | Acts 8:29-38 | the traveller who read Isaiah in his chariot and was baptized on the way
Ananias | m | Acts 9:10-18 | the disciple in Damascus who helped Saul to see again
Barnabas | m | Acts 11:22-26 | the good man who brought Saul to the church in Antioch |  | 3
Aeneas | m | Acts 9:32-35 | the man of Lydda who got up and made his bed after eight years |  | 3
Dorcas | f | Acts 9:36-42 | the kind woman of Joppa who made coats for people | Tabitha
Cornelius | m | Acts 10:1-8; Acts 10:24-33 | the centurion who sent for Peter after an angel came |  | 3
Rhoda | f | Acts 12:12-16 | the girl who was so glad that she left Peter standing at the gate |  | 3
Paul | m | Acts 9:3-9; Acts 18:1-4; Acts 28:1-6 | the tentmaker who carried the good news from city to city | Saul | 1
Lydia | f | Acts 16:13-15 | the seller of purple who opened her house to Paul
Silas | m | Acts 16:23-26 | the friend who sang with Paul in prison at midnight
Aquila | m | Acts 18:1-4 | the tentmaker from Pontus who took Paul into his home |  | 3
Priscilla | f | Acts 18:1-4; Acts 18:24-28 | the tentmaker who taught Apollos with her husband Aquila |  | 3
Apollos | m | Acts 18:24-28 | the fine speaker from Alexandria who was glad to learn more |  | 3
Demetrius | m | Acts 19:23-29 | the silversmith who started an uproar in Ephesus |  | 3
Eutychus | m | Acts 20:7-12 | the young man who fell asleep in a window while Paul was preaching |  | 3
Agabus | m | Acts 21:10-14 | the prophet who tied himself up with Paul\u2019s belt |  | 3
Agrippa | m | Acts 26:24-32 | the king who told Paul that he was almost persuaded |  | 3
Julius | m | Acts 27:1-6 | the centurion who was kind to Paul on the way to Rome |  | 3
Publius | m | Acts 28:7-10 | the chief man of the island, who took Paul in for three days |  | 3
Phebe | f | Romans 16:1-2 | a servant of the church at Cenchrea, who helped many people |  | 3
Epaphroditus | m | Philippians 2:25-30 | the messenger from Philippi who was very sick and got well |  | 3
Timothy | m | 2 Timothy 1:2-7 | the young helper of Paul, whose mother and grandmother had faith first | Timotheus
Eunice | f | 2 Timothy 1:2-7 | the mother of Timothy, who passed her faith on to him
Onesiphorus | m | 2 Timothy 1:16-18 | the friend who looked all over Rome until he found Paul |  | 3
Philemon | m | Philemon 1:1-9; Philemon 1:17-22 | the friend Paul asked to welcome Onesimus home
Onesimus | m | Philemon 1:10-17 | the servant Paul sent home as a brother |  | 3
`.trim().split('\n').map(row => {
  const [name, sex, refs, was, also = '', level] = row.split('|').map(s => s.trim());
  return { name, woman: sex === 'f', refs: refs.split('; '), was, also: also ? also.split(', ') : [], ...levelOf(level) };
});

export type Story = Level & { title: string; ref: string; tags: string[]; road: boolean };
/**
 * Emoji Stories, Crossroads and Did That Happen?: title | where it is | what is in it | r if it makes a good choosing
 * game | level. Two stories that share one thing can be taken for each other, which is how the wrong titles are found.
 */
export const STORIES: readonly Story[] = `
Adam names the animals | Genesis 2:18-20 | animal garden
Eve and the fruit | Genesis 3:1-6 | garden tree fruit | | 1
Noah builds the ark | Genesis 6:14-22 | boat building animal | r | 1
Noah sends out a dove | Genesis 8:6-12 | bird water | r
A rainbow in the cloud | Genesis 9:12-17 | sky promise | | 1
The tower of Babel | Genesis 11:1-9 | building sky | r | 1
Abram leaves home | Genesis 12:1-7 | journey tent | r
Lot chooses the green valley | Genesis 13:5-12 | field journey family | r | 3
Abram counts the stars | Genesis 15:1-6 | night sky | | 3
Hagar meets an angel at a well | Genesis 16:7-14 | well angel desert
Three visitors at Abraham\u2019s tent | Genesis 18:1-8 | food tent visitor | r
Rebekah and the thirsty camels | Genesis 24:17-21 | well animal | r
Esau swaps his birthright for dinner | Genesis 25:29-34 | food brothers | r
Isaac digs the wells again | Genesis 26:18-25 | well work tent | r | 3
Jacob\u2019s ladder | Genesis 28:10-17 | night sky dream | r
Jacob meets Rachel at the well | Genesis 29:1-10 | well sheep | r
Jacob wrestles until morning | Genesis 32:24-30 | night morning wrestling
Jacob and Esau make up | Genesis 33:1-11 | brothers journey | r | 3
Joseph\u2019s coat of many colours | Genesis 37:3-10 | clothes dream brothers | r | 1
Joseph explains the king\u2019s dreams | Genesis 41:25-36 | dream king food | r
The silver cup in the sack | Genesis 44:1-13 | food brothers money | r
Joseph tells his brothers who he is | Genesis 45:1-11 | brothers king | r
The baby in the basket | Exodus 2:1-10 | baby river | r | 1
Moses helps seven sisters | Exodus 2:15-21 | well sheep sisters | r | 3
The burning bush | Exodus 3:1-10 | fire sheep mountain | r | 1
Moses\u2019 rod turns into a snake | Exodus 4:1-5 | animal stick
Frogs all over Egypt | Exodus 8:1-10 | animal river king | r
Locusts eat everything green | Exodus 10:12-19 | bug wind field
The pillar of cloud and of fire | Exodus 13:17-22 | fire sky journey
Crossing the Red Sea | Exodus 14:13-22 | sea journey stick | r | 1
Bread from heaven | Exodus 16:11-18 | food morning | r
Water out of a rock | Exodus 17:1-6 | water stick journey | r
Aaron and Hur hold up Moses\u2019 hands | Exodus 17:9-12 | mountain friends | r | 3
Jethro gives Moses good advice | Exodus 18:17-24 | tent work | r | 3
Moses and his shining face | Exodus 34:29-35 | mountain light
Grapes too big for one man | Numbers 13:21-27 | food journey spy | r
Aaron\u2019s rod grows almonds | Numbers 17:5-9 | stick flower morning | r | 3
The donkey that talked | Numbers 22:23-31 | animal angel journey | r
Five sisters ask for land | Numbers 27:1-7 | sisters field asking | r | 3
Rahab hides the spies | Joshua 2:3-7 | spy roof night | r
Twelve stones from the Jordan | Joshua 4:1-9 | river stone | r | 3
Joshua is told about Jericho | Joshua 6:1-5 | trumpet walls
Gideon and the fleece | Judges 6:36-40 | night morning sheep | r
Gideon\u2019s three hundred | Judges 7:2-7 | water army | r
Gideon and the barley loaf dream | Judges 7:9-15 | dream food army | r | 3
Manoah offers an angel lunch | Judges 13:15-21 | angel food fire | r | 3
Samson finds honey in a lion | Judges 14:5-9 | honey animal bug | r
Ruth stays with Naomi | Ruth 1:14-19 | journey friends | r
Ruth gathers barley | Ruth 2:2-9 | field food work | r
Hannah prays for a son | 1 Samuel 1:10-20 | temple prayer baby | r
Samuel hears his name in the night | 1 Samuel 3:2-10 | night temple sleep | r
The cows that knew the way | 1 Samuel 6:7-15 | animal road box | r | 3
Saul looks for lost donkeys | 1 Samuel 9:3-10 | animal journey lost | r
Saul hides among the baggage | 1 Samuel 10:20-24 | king hiding | r | 3
Jonathan tastes the honey | 1 Samuel 14:24-30 | honey food forest | r | 3
David is chosen | 1 Samuel 16:6-13 | sheep king brothers | r
David and Goliath | 1 Samuel 17:38-45 | stone giant army | r | 1
Jonathan gives David his robe | 1 Samuel 18:1-4 | friends clothes
Jonathan\u2019s secret arrows | 1 Samuel 20:35-42 | friends field | r | 3
David spares Saul in a cave | 1 Samuel 24:4-8 | cave king clothes | r
Abigail packs a picnic | 1 Samuel 25:18-20 | food animal journey | r | 3
David dances before the ark | 2 Samuel 6:12-15 | music king dance
A place at the king\u2019s table | 2 Samuel 9:6-13 | food king friends | r | 3
Two spies down a well | 2 Samuel 17:17-21 | well spy hiding | r | 3
Water from the well at the gate | 2 Samuel 23:13-17 | well army friends | r | 3
Solomon asks for wisdom | 1 Kings 3:5-13 | dream king night | r
A temple built without a hammer | 1 Kings 6:7-14 | building temple stone | | 3
The Queen of Sheba comes to visit | 1 Kings 10:1-9 | king gold visitor | r
Solomon\u2019s ships come home | 1 Kings 10:21-25 | boat gold animal
Elijah is fed by ravens | 1 Kings 17:2-6 | bird food brook | r
The flour that never ran out | 1 Kings 17:10-16 | food widow | r
Fire on Mount Carmel | 1 Kings 18:30-39 | fire mountain water | r
A cloud as small as a hand | 1 Kings 18:41-45 | rain sea sky | r | 3
An angel bakes for Elijah | 1 Kings 19:4-8 | angel food sleep | r
The still small voice | 1 Kings 19:9-13 | mountain wind cave | r
Elisha leaves his oxen behind | 1 Kings 19:19-21 | animal field clothes | r | 3
Elijah and the chariot of fire | 2 Kings 2:8-14 | fire sky horse | r
The sun on the water fools an army | 2 Kings 3:20-23 | army morning water | | 3
The oil that kept pouring | 2 Kings 4:1-7 | oil widow | r
A little room for Elisha | 2 Kings 4:8-13 | house visitor building | r | 3
Something bad in the stew | 2 Kings 4:38-41 | food plant cooking | r | 3
Twenty loaves for a hundred men | 2 Kings 4:42-44 | bread crowd kindness | r | 3
Naaman washes seven times | 2 Kings 5:9-15 | river healing | r
The axe head that floated | 2 Kings 6:1-7 | river stick work | r | 3
Horses of fire on the hill | 2 Kings 6:14-17 | horse fire mountain | r
Four hungry men and an empty camp | 2 Kings 7:3-9 | tent food night | r | 3
The chest with a hole in the lid | 2 Kings 12:9-15 | money temple work | r | 3
The shadow that went backward | 2 Kings 20:8-11 | sun king healing | r
Josiah and the lost book | 2 Kings 22:3-10 | book king temple | r | 3
The singers go first | 2 Chronicles 20:20-22 | music army | | 3
Nehemiah rides round the walls at night | Nehemiah 2:11-18 | walls night building | r | 3
Building a wall with one hand | Nehemiah 4:15-18 | walls building work | r
Ezra reads to everybody | Nehemiah 8:1-8 | book crowd | r | 3
Esther invites the king to dinner | Esther 5:1-8 | king food queen | r
The king who could not sleep | Esther 6:1-8 | king night horse book | r
Jeremiah watches a potter | Jeremiah 18:1-6 | clay work house | r
Old rags save Jeremiah | Jeremiah 38:7-13 | clothes king mud | r | 3
Ezekiel eats a book | Ezekiel 3:1-4 | book honey eating | | 3
Daniel and the vegetables | Daniel 1:8-16 | food king | r
The king\u2019s dream of a statue | Daniel 2:31-35 | dream king statue
Three friends in the furnace | Daniel 3:24-28 | fire king friends
The king who ate grass | Daniel 4:29-34 | king animal field
The hand that wrote on the wall | Daniel 5:1-9 | king wall writing | r | 1
Daniel in the lions\u2019 den | Daniel 6:16-23 | animal king night | r | 1
Jonah runs the wrong way | Jonah 1:1-6 | boat sea storm sleep | r
Jonah and the great fish | Jonah 1:11-17 | sea fish animal | r | 1
Even the animals wore sackcloth | Jonah 3:3-10 | king animal clothes | r
Jonah and the shady plant | Jonah 4:5-11 | sun plant | r
The wise men follow the star | Matthew 2:7-12 | night sky gold journey | r | 1
Joseph takes the family to Egypt | Matthew 2:13-15 | night journey family
John the Baptist at the Jordan | Matthew 3:1-6 | river honey desert
Jesus is baptized | Matthew 3:13-17 | river bird sky | | 1
Four fishermen leave their nets | Matthew 4:18-22 | fish boat brothers | r
Salt and a city on a hill | Matthew 5:13-16 | salt light mountain
Look at the birds and the lilies | Matthew 6:26-30 | bird flower field
A house on rock, a house on sand | Matthew 7:24-27 | house rain building
Matthew leaves his desk | Matthew 9:9-13 | money food | r
The sower and the seed | Matthew 13:3-9 | seed bird field
The mustard seed | Matthew 13:31-32 | seed tree bird
Treasure in a field | Matthew 13:44-46 | field money pearl
Peter walks on the water | Matthew 14:24-33 | water storm night | r | 1
Peter wants to build three tents | Matthew 17:1-8 | mountain light tent | r
The coin in the fish\u2019s mouth | Matthew 17:24-27 | fish money | r
The workers who came last | Matthew 20:1-15 | field work money | r
The coin with Caesar on it | Matthew 22:17-22 | money king question
Ten lamps at a wedding | Matthew 25:1-13 | light wedding night | r
The talents and the hole in the ground | Matthew 25:14-27 | money field journey | r
Peter\u2019s mother in law gets up | Mark 1:29-31 | healing house bed
Down through the roof | Mark 2:1-12 | roof friends healing crowd | r
Jesus calms the storm | Mark 4:35-41 | boat storm sleep | r | 1
Jesus blesses the children | Mark 10:13-16 | children kindness | r
Bartimaeus shouts for help | Mark 10:46-52 | healing road crowd | r
The widow\u2019s two mites | Mark 12:41-44 | money widow temple
The stone is rolled away | Mark 16:2-6 | morning stone angel | | 1
Zacharias cannot speak | Luke 1:59-64 | baby writing | r | 3
No room in the inn | Luke 2:1-7 | baby journey animal | | 1
The shepherds hear the news | Luke 2:8-16 | sheep night angel | r | 1
Simeon holds the baby Jesus | Luke 2:25-32 | baby temple
Jesus stays behind in the temple | Luke 2:41-49 | temple journey family | r
Nets so full they broke | Luke 5:3-10 | fish boat | r
Jesus prays all night on a mountain | Luke 6:12-16 | night mountain prayer
The centurion who trusted one word | Luke 7:2-10 | soldier healing house | r
The good Samaritan | Luke 10:30-37 | road kindness | r | 1
Martha and Mary | Luke 10:38-42 | house sisters food | r
The friend at midnight | Luke 11:5-10 | night bread door | r | 3
The man who built bigger barns | Luke 12:16-21 | building food field | r
One more year for the fig tree | Luke 13:6-9 | tree garden work | r
The supper with empty chairs | Luke 14:16-23 | food party road | r
The lost sheep | Luke 15:3-7 | sheep party | r | 1
The lost coin | Luke 15:8-10 | money house light | r
The son who came home | Luke 15:17-24 | family party road | r | 1
Ten are healed and one says thanks | Luke 17:11-19 | healing road thanks | r
The widow who would not give up | Luke 18:1-8 | widow door asking | r
Zacchaeus climbs a tree | Luke 19:1-9 | tree money crowd | r | 1
A colt for Jerusalem | Luke 19:29-38 | animal crowd road | r
The road to Emmaus | Luke 24:28-35 | road bread evening | r
Nathanael under the fig tree | John 1:45-51 | tree friends seeing | r
Water into wine | John 2:1-11 | wedding water | r | 1
Nicodemus comes at night | John 3:1-8 | night visitor wind
The woman at the well | John 4:6-15 | well water road | r
The pool with five porches | John 5:2-9 | healing water bed | r | 3
Five loaves and two fishes | John 6:5-13 | food fish crowd | r | 1
The man who washed in Siloam | John 9:6-11 | healing water mud | r
Lazarus comes out | John 11:38-44 | cave stone friends | | 1
Perfume fills the house | John 12:1-8 | house food perfume
Jesus washes his friends\u2019 feet | John 13:3-15 | water friends | r
She took him for the gardener | John 20:11-18 | garden morning angel
Thomas wants to see for himself | John 20:24-29 | house friends hand | | 1
Breakfast on the beach | John 21:8-14 | fish fire morning boat | r
Up into a cloud | Acts 1:9-12 | sky mountain clouds
Wind and flames at Pentecost | Acts 2:1-8 | wind fire house
The man at the gate called Beautiful | Acts 3:1-10 | gate healing temple | r | 3
Philip runs after a chariot | Acts 8:27-38 | horse road book water | r | 3
A bright light on the road to Damascus | Acts 9:3-9 | road light | r
Paul goes down in a basket | Acts 9:23-25 | walls night basket | r
Dorcas and her coats | Acts 9:36-42 | clothes widow | | 3
Cornelius sends for Peter | Acts 10:1-8 | angel soldier house | r | 3
Peter on the roof | Acts 10:9-20 | roof animal food dream | r
An angel lets Peter out | Acts 12:5-11 | angel night gate sleep | r
Rhoda forgets to open the door | Acts 12:12-16 | door night party | r | 3
Taken for gods in Lystra | Acts 14:8-15 | healing crowd animal | r | 3
A man in a dream asks for help | Acts 16:9-12 | dream boat night | r | 3
Lydia by the river | Acts 16:13-15 | river house clothes | | 3
Singing in prison | Acts 16:23-26 | night music door | r
Two hours of shouting in Ephesus | Acts 19:28-35 | crowd shouting city | r | 3
Eutychus nods off | Acts 20:7-12 | window night sleep | r | 3
Paul\u2019s nephew hears a secret | Acts 23:16-22 | soldier family secret | r | 3
Overboard with the cargo | Acts 27:18-25 | boat storm angel | r
Everyone swims to shore | Acts 27:39-44 | boat sea storm | r | 3
Paul shakes off a snake | Acts 28:1-6 | fire animal rain | r | 3
Onesimus goes home | Philemon 1:10-17 | journey friends writing | | 3
Gates made of pearl | Revelation 21:10-21 | gate gold city
`.trim().split('\n').map(row => {
  const [title, ref, tags, road, level] = row.split('|').map(s => s.trim());
  return { title, ref, tags: tags.split(' '), road: road === 'r', ...levelOf(level) };
});

export type Basketful = { name: string; hard: number; sorts: string[]; refs: string[]; words: string[] };
/**
 * Four Baskets: name | 1 easy to 3 hard | what sort of things they are | where they are listed | the words that may be used.
 * Every word stands in the verses named. Two lists of the same sort never meet in one puzzle, so no word can fit two baskets.
 */
export const LISTS: readonly Basketful[] = `
Fruit of the Spirit | 1 | virtue | Galatians 5:22-23 | Love, Joy, Peace, Gentleness, Goodness, Faith, Meekness
Plagues of Egypt | 1 | plague bug weather animal | Psalm 105:28-36 | Frogs, Flies, Lice, Hail, Locusts, Darkness
Sons of Jacob | 1 | person | Exodus 1:2-4 | Reuben, Simeon, Levi, Judah, Benjamin, Dan, Naphtali, Gad, Asher, Zebulun, Issachar
Apostles | 1 | person | Matthew 10:2-4 | Peter, Andrew, James, John, Philip, Bartholomew, Thomas, Matthew
Fishermen who followed Jesus | 1 | person | Matthew 4:18-21 | Peter, Andrew, James, John
Jewels on the high priest\u2019s breastplate | 2 | jewel | Exodus 28:17-20 | Topaz, Emerald, Sapphire, Diamond, Agate, Amethyst, Beryl, Onyx, Jasper
Jewels in the walls of the holy city | 2 | jewel | Revelation 21:19-20 | Jasper, Sapphire, Emerald, Beryl, Topaz, Amethyst, Jacinth
The armour of God | 1 | armour clothes | Ephesians 6:14-17 | Breastplate, Shield, Helmet, Sword
Food Israel missed from Egypt | 2 | food plant | Numbers 11:5 | Fish, Cucumbers, Melons, Leeks, Onions, Garlick
Found in the promised land | 2 | food plant tree | Deuteronomy 8:8 | Wheat, Barley, Vines, Pomegranates, Honey
Spices in a garden | 3 | spice plant | Song of Solomon 4:14 | Spikenard, Saffron, Calamus, Cinnamon, Frankincense, Myrrh, Aloes
Make some noise in Psalm 150 | 1 | music | Psalm 150:3-5 | Trumpet, Psaltery, Harp, Timbrel, Organs, Cymbals
The band in Babylon | 2 | music | Daniel 3:5 | Cornet, Flute, Harp, Sackbut, Psaltery, Dulcimer
Animals getting along in Isaiah | 1 | animal | Isaiah 11:6-7 | Wolf, Lamb, Leopard, Kid, Calf, Lion, Cow, Bear, Ox
Small but very wise | 2 | animal bug | Proverbs 30:25-28 | Ants, Conies, Locusts, Spider
Birds on a very long list | 1 | animal bird | Leviticus 11:13-19 | Eagle, Vulture, Kite, Raven, Owl, Hawk, Cormorant, Swan, Pelican, Stork, Heron
Animals God tells Job about | 2 | animal bird | Job 39:1-27 | Goats, Unicorn, Peacocks, Ostrich, Horse, Hawk, Eagle
Rivers by Eden | 3 | river place | Genesis 2:11-14 | Pison, Gihon, Hiddekel, Euphrates
Metals in the camp | 1 | metal | Numbers 31:22 | Gold, Silver, Brass, Iron, Tin, Lead
Trees for the desert | 2 | tree plant | Isaiah 41:19 | Cedar, Myrtle, Fir, Pine, Box
What the high priest wore | 2 | clothes armour | Exodus 28:4 | Breastplate, Ephod, Robe, Coat, Mitre, Girdle
Isaiah\u2019s list of finery | 3 | clothes | Isaiah 3:18-23 | Bracelets, Mufflers, Bonnets, Headbands, Earrings, Rings, Hoods, Glasses
Supper for David\u2019s tired men | 2 | food | 2 Samuel 17:28-29 | Beans, Lentiles, Honey, Butter, Cheese, Flour, Wheat, Barley
Packed by Abigail | 1 | food | 1 Samuel 25:18 | Loaves, Corn, Raisins, Figs
A present from Jacob | 3 | food spice | Genesis 43:11 | Balm, Honey, Spices, Myrrh, Nuts, Almonds
The first family on the ark | 1 | person | Genesis 7:13 | Noah, Shem, Ham, Japheth
Four friends in Babylon | 2 | person | Daniel 1:6 | Daniel, Hananiah, Mishael, Azariah
Friends Paul says hello to in Rome | 3 | person | Romans 16:3-15 | Priscilla, Aquila, Mary, Urbane, Rufus, Hermas, Julia, Nereus, Olympas
Churches in Revelation | 2 | place | Revelation 1:11 | Ephesus, Smyrna, Pergamos, Thyatira, Sardis, Philadelphia, Laodicea
Where the Pentecost crowd came from | 3 | place | Acts 2:9-10 | Mesopotamia, Cappadocia, Pontus, Asia, Phrygia, Pamphylia, Egypt, Libya, Rome
On Solomon\u2019s ships | 1 | metal animal | 1 Kings 10:22 | Gold, Silver, Ivory, Apes, Peacocks
Words of the Lord\u2019s Prayer | 1 | prayer | Matthew 6:9-13 | Heaven, Kingdom, Bread, Debts, Glory, Power
Blessed are the... | 1 | virtue | Matthew 5:3-9 | Poor, Meek, Merciful, Pure, Peacemakers
Things Peter says to add up | 3 | virtue | 2 Peter 1:5-7 | Faith, Virtue, Knowledge, Temperance, Patience, Godliness, Kindness, Charity
Think on these things | 2 | virtue | Philippians 4:8 | True, Honest, Just, Pure, Lovely
The kingdom of heaven is like... | 2 | kingdom | Matthew 13:31-47 | Mustard, Leaven, Treasure, Pearl, Net
Made in the first six days | 1 | creation light weather plant animal | Genesis 1:3-25 | Light, Seas, Grass, Stars, Whales, Cattle
Jesus said, I am the... | 1 | light food plant job house | John 6:35; John 8:12; John 10:9-11; John 15:1 | Bread, Light, Door, Shepherd, Vine
In Noah\u2019s building plans | 2 | house building | Genesis 6:14-16 | Gopher, Pitch, Window, Door, Rooms
Weather in Psalm 148 | 1 | weather | Psalm 148:8 | Hail, Snow, Vapour, Wind
On the mountain with Elijah | 2 | weather | 1 Kings 19:11-12 | Wind, Earthquake, Fire, Voice
A time to... | 1 | verb | Ecclesiastes 3:2-8 | Laugh, Dance, Sew, Speak, Build
In the tabernacle | 2 | house | Exodus 31:7-9 | Ark, Table, Candlestick, Altar, Laver
In Elisha\u2019s little room | 1 | house | 2 Kings 4:10 | Bed, Table, Stool, Candlestick
Parts of one body | 1 | body | 1 Corinthians 12:15-21 | Foot, Hand, Ear, Eye, Head
Mountains | 2 | place | Genesis 8:4; Exodus 19:20; Deuteronomy 34:1; 1 Kings 18:20; Psalm 125:1; Psalm 133:3 | Ararat, Sinai, Nebo, Carmel, Zion, Hermon
Prophets with a book | 1 | person | Isaiah 1:1; Jeremiah 1:1; Ezekiel 1:3; Hosea 1:1; Joel 1:1; Amos 1:1; Jonah 1:1; Micah 1:1; Nahum 1:1 | Isaiah, Jeremiah, Ezekiel, Hosea, Joel, Amos, Jonah, Micah, Nahum
Kings of Judah | 2 | person | 2 Kings 18:1; 2 Kings 22:1; 1 Kings 15:9; 1 Kings 22:41; 2 Chronicles 26:1 | Hezekiah, Josiah, Asa, Jehoshaphat, Uzziah
Women of the Old Testament | 1 | person | Genesis 3:20; Genesis 17:15; Genesis 24:15; Genesis 29:6; Ruth 1:4; Exodus 15:20; Judges 4:4; 1 Samuel 1:2; Esther 2:7 | Eve, Sarah, Rebekah, Rachel, Ruth, Miriam, Deborah, Hannah, Esther
Places Jesus went | 1 | place | Matthew 2:1; Luke 4:16; Matthew 4:13; John 2:1; John 12:1; Luke 19:1 | Bethlehem, Nazareth, Capernaum, Cana, Bethany, Jericho
In the shepherd\u2019s psalm | 1 | psalm house | Psalm 23:2-5 | Pastures, Waters, Rod, Staff, Table, Cup, Oil
Money in the Bible | 2 | money | Mark 12:42; Matthew 20:2; Matthew 25:15; Genesis 23:15; Luke 19:13 | Mites, Penny, Talents, Shekels, Pounds
Ways to measure | 3 | measure | 1 Samuel 17:4; Ezekiel 45:11; Luke 24:13 | Cubits, Span, Ephah, Homer, Bath, Furlongs
On board Paul\u2019s ship | 2 | ship | Acts 27:29-44 | Anchors, Rudder, Mainsail, Ropes, Boat, Boards
Cities of refuge | 3 | place | Joshua 20:7-8 | Kedesh, Shechem, Hebron, Bezer, Ramoth, Golan
Jesse\u2019s sons | 3 | person | 1 Chronicles 2:13-15 | Eliab, Abinadab, Shimma, Nethaneel, Raddai, Ozem, David
The daughters of Zelophehad | 3 | person | Numbers 27:1 | Mahlah, Noah, Hoglah, Milcah, Tirzah
Men who gave Job their advice | 2 | person | Job 2:11; Job 32:2 | Eliphaz, Bildad, Zophar, Elihu
Seven helpers in the first church | 3 | person | Acts 6:5 | Stephen, Philip, Prochorus, Nicanor, Timon, Parmenas, Nicolas
Cloth in the last chapter of Proverbs | 2 | clothes colour | Proverbs 31:13-24 | Wool, Flax, Scarlet, Silk, Purple, Linen
Colours in the palace of Ahasuerus | 2 | colour | Esther 1:6 | White, Green, Blue, Purple, Red, Black
Feasts of Israel | 2 | feast | Leviticus 23:5; Deuteronomy 16:16; Acts 2:1; Leviticus 23:24 | Passover, Weeks, Tabernacles, Pentecost, Trumpets
Who does what in the church | 2 | job | Ephesians 4:11 | Apostles, Prophets, Evangelists, Pastors, Teachers
In Isaiah\u2019s workshop | 2 | tool | Isaiah 44:12-13 | Tongs, Hammers, Rule, Line, Planes, Compass
Weather in the book of Job | 1 | weather | Job 37:6-11; Job 38:22-29 | Snow, Rain, Whirlwind, Frost, Hail, Lightning, Dew, Ice
Stars in the book of Job | 3 | sky | Job 9:9; Job 38:31-32 | Arcturus, Orion, Pleiades, Mazzaroth
What Abraham put on the table | 2 | food | Genesis 18:6-8 | Meal, Cakes, Butter, Milk, Calf
Ezekiel\u2019s bread recipe | 3 | food plant | Ezekiel 4:9 | Wheat, Barley, Beans, Lentiles, Millet, Fitches
Birds all through the Bible | 1 | animal bird | Genesis 8:7-8; Psalm 84:3; Matthew 23:37; Exodus 19:4; Exodus 16:13 | Raven, Dove, Sparrow, Swallow, Hen, Eagles, Quails
Bugs in the Bible | 1 | animal bug | Proverbs 6:6; Judges 14:8; Matthew 6:19; Matthew 23:24; Exodus 8:21; 1 Samuel 26:20; Ecclesiastes 12:5 | Ant, Bees, Moth, Gnat, Flies, Flea, Grasshopper
On the farm | 1 | animal | Luke 15:4; Luke 15:29-30; Luke 14:19; Matthew 23:37; Genesis 24:19; Matthew 8:30 | Sheep, Kid, Calf, Oxen, Hen, Camels, Swine
Trees all through the Bible | 1 | tree plant | Genesis 3:7; Genesis 8:11; Exodus 15:27; 2 Samuel 18:9; 1 Kings 4:33; Luke 19:4; Psalm 137:2; 1 Kings 19:5 | Fig, Olive, Palm, Oak, Cedar, Sycomore, Willows, Juniper
Fruit in the Bible | 1 | food plant fruit | Numbers 13:23; Joel 1:12; Micah 6:15; Numbers 11:5; 1 Samuel 30:12 | Grapes, Figs, Pomegranates, Apple, Olives, Melons, Raisins
Jobs in the Bible | 1 | job | Mark 6:3; Acts 18:3; Jeremiah 18:3; Genesis 40:1; Acts 10:6; Colossians 4:14 | Carpenter, Tentmakers, Potter, Butler, Baker, Tanner, Physician
Rivers of the Bible | 2 | river place | 2 Kings 5:10-12; Genesis 15:18; Judges 4:7; Genesis 32:22; Ezekiel 1:1 | Jordan, Abana, Pharpar, Euphrates, Kishon, Jabbok, Chebar
Women of the New Testament | 1 | person | Luke 10:38-39; Luke 2:36; Luke 1:5; Luke 8:3; Acts 12:13; Acts 9:36; Acts 16:14 | Martha, Mary, Anna, Elisabeth, Joanna, Susanna, Rhoda, Dorcas, Lydia
Women in Paul\u2019s life and letters | 3 | person | Romans 16:1-3; 2 Timothy 1:5; Philippians 4:2; Acts 17:34 | Phebe, Priscilla, Lois, Eunice, Euodias, Syntyche, Damaris
Judges of Israel | 2 | person | Judges 3:9; Judges 3:15; Judges 4:4; Judges 6:11; Judges 10:1-3; Judges 13:24 | Othniel, Ehud, Deborah, Gideon, Tola, Jair, Samson
Kings of other countries | 2 | person | Exodus 5:1; Ezra 1:1; Daniel 6:9; Esther 1:1; 1 Kings 5:1; Daniel 1:1 | Pharaoh, Cyrus, Darius, Ahasuerus, Hiram, Nebuchadnezzar
Cities where Paul stopped | 2 | place | Acts 14:6; Acts 16:12; Acts 17:10; Acts 17:15; Acts 18:1; Acts 19:1 | Lystra, Derbe, Philippi, Berea, Athens, Corinth, Ephesus
Islands in the New Testament | 3 | place | Acts 13:4; Acts 27:7; Acts 28:1; Revelation 1:9; Acts 20:15; Acts 21:1 | Cyprus, Crete, Melita, Patmos, Chios, Samos, Rhodes
Parts of the golden lampstand | 3 | house light | Exodus 25:31 | Shaft, Branches, Bowls, Knops, Flowers
As long as the earth lasts | 1 | time weather | Genesis 8:22 | Harvest, Cold, Heat, Summer, Winter, Day, Night
Words about manna | 2 | food | Exodus 16:14-31 | Dew, Frost, Coriander, Wafers, Honey, Omer
Treasures wisdom is worth more than | 2 | jewel metal | Job 28:15-19 | Gold, Silver, Onyx, Sapphire, Crystal, Coral, Pearls, Rubies, Topaz
Jacob\u2019s family | 2 | person | Genesis 28:5; Genesis 29:16; Genesis 30:21-24 | Rebekah, Esau, Laban, Leah, Rachel, Dinah, Joseph
Welcome home for the lost son | 1 | clothes food party | Luke 15:22-25 | Robe, Ring, Shoes, Calf, Dancing
What Goliath wore and carried | 2 | armour clothes | 1 Samuel 17:5-7 | Helmet, Coat, Greaves, Target, Spear, Shield
What David took to meet Goliath | 1 | armour tool | 1 Samuel 17:40 | Staff, Stones, Bag, Scrip, Sling
Music when the ark came home | 2 | music | 1 Chronicles 15:28 | Shouting, Cornet, Trumpets, Cymbals, Psalteries, Harps
Told to sing praise in Psalm 148 | 1 | sky creation | Psalm 148:2-4 | Angels, Sun, Moon, Stars, Heavens, Waters
Everybody gets a turn in Psalm 148 | 2 | animal creation people | Psalm 148:10-12 | Beasts, Cattle, Kings, Princes, Judges, Maidens, Children
What went into the holy oil | 3 | spice plant | Exodus 30:23-24 | Myrrh, Cinnamon, Calamus, Cassia, Olive
`.trim().split('\n').map(row => {
  const [name, hard, sorts, refs, words] = row.split('|').map(s => s.trim());
  return { name, hard: Number(hard), sorts: sorts.split(' '), refs: refs.split('; '), words: words.split(', ') };
});

/**
 * What the last basket can be about: everyday things, nothing to do with the Bible. After the slash, the sorts of lists that it
 * never goes with: dogs next to the animals of Isaiah would be a puzzle with two right answers.
 */
export const EVERYDAY: readonly { what: string; sorts: string[] }[] = `
a coat pocket/clothes | the beach/weather creation | a school bag | rainy days/weather | things that squeak/animal music | things that roll | things with handles/house | things with holes | things you lose | bedtime/house | a toolbox/building metal
an orchestra/music | ball games | breakfast/food | cheese/food | soup/food | bread and cakes/food | hats/clothes armour | shoes/clothes | things that stick | things that float/ship | things that bounce | things that fold/clothes | things on wheels
a camping trip/weather food | the attic/house | a sewing box/clothes | the post office | a birthday party/food | the barber | the library | a bus ride | the bathroom/house | things that hum/music bug | things that are soft/clothes | sandwiches/food
fruit/food plant tree | vegetables/food plant | biscuits/food | dances/verb music | garden tools/plant | dogs/animal | cats/animal | ponds/animal plant weather | paper things | things with buttons/clothes | things with teeth/animal body | a handbag
waiting rooms | the dentist/body | a picnic/food | card games/person | playground rides/verb | kinds of knot | the kitchen drawer/house food metal | things that go click | board games | a school desk | bicycles/metal | the hairdresser | jam/food plant | buttons and zips/clothes
a snowy day/weather | things in a wallet/money | a picnic blanket/food | things you whisper | the glove box of a car | things that melt/food weather | things that glow/light sky | things that need batteries/light music | a doctor\u2019s bag/body tool | things with strings/music tool | things on a wall/house building | what a cat does all day/animal verb
a lemonade stand/food money fruit | things you fold | a rainy bus stop/weather | things with zips/clothes | kinds of chair/house | the front porch/house | a train station | a fishing trip/animal food ship | things you knock over | a farmers\u2019 market/food plant fruit | things that go in pairs/clothes body | a pillow fort/house building | what a dog wants/animal food | things in a jar/food bug spice
a garage sale/house | words for a good nap/time | things that spin/weather music | pizza toppings/food plant | pancakes/food | a lunch box/food fruit | a haircut/body tool | things with lids/house | the top shelf/house food | a puppet show/person people | sounds at night/animal bug weather music | things you blow/music weather | what a baby needs/food clothes people | things with a switch/light tool
a swimming pool/clothes | things with pages | a clown\u2019s car | things in the freezer/food weather | a magician\u2019s hat/animal bird | a treehouse/tree plant building | the school play/clothes people job | things made of wood/tree tool house | a knitting circle/clothes | the car wash | a stationery shop/colour | things that stack/food building | things on a string/bug | a road trip/food | the dog park/animal
`.trim().split(/\s*[|\n]\s*/).map(one => {
  const [what, sorts = ''] = one.split('/');
  return { what, sorts: sorts ? sorts.split(' ') : [] };
});

/** What the Potluck jokes can be about. A few are picked each time, or the model tells the same dozen every week. */
export const TOPICS: readonly string[] =
  'sheep with opinions|sandals|folding chairs|casseroles|a very long journey|camels|a leaky tent|too many figs|a stubborn donkey|a fishing net with a hole|matching robes|a boat full of animals|a lost sock|a potluck with nine potato salads|a loud trumpet|a goat at the picnic|forty years of walking|a shepherd with a cold|a nap under a fig tree|the last piece of cake|a map held upside down|a choir with one song|locusts as a snack|a raven that delivers lunch|a wall that needs fixing|a sandwich for a giant|a very small harp|a beard with crumbs in it|a coat with too many colours|a whale of a headache|an umbrella for forty days|a basket by the river|a noisy rooster|a queue at the well|a roof with a hole in it|a neighbour with a cow|a bag of beans|a very tall ladder|an extra loaf|two turtledoves who argue|a tower that leans|a scroll nobody can read|an ant who works too hard|pomegranate stains|a tambourine solo|a late train|a tired innkeeper|hats made of reeds|a cart with one wheel|mud pies|a camel with an attitude|somebody\u2019s loud uncle|a tent with no door|the longest line for the well|bread that did not rise|a very slow parade|an oasis with a gift shop|a rooster with bad timing|the wrong end of a donkey|a robe two sizes too big|soup on day thirty nine|a yard sale in the desert|the neighbour\u2019s trumpet lessons|a goat who eats the map|cousins who came for one night|a boat with no umbrella stand|figs for breakfast again|the committee for parking camels|a shepherd\u2019s lunch break|one sock in the Jordan|sand in everything|a wobbly folding table|the secret ingredient|a raisin cake of unknown age|an ox who will not move|a hat for a camel|a lost recipe for lentils|the quiet kid\u2019s drum solo|a picnic in the rain|two left sandals|a suspicious casserole|the world\u2019s smallest tambourine|a snoring tent mate|a well with an echo|pigeons at the picnic|a borrowed ladder|a list with forty names on it|leftovers for a week|the last clean robe|somebody who brought a flute|a fish of record size|a shortcut that was not one|a very proud peacock|olives in odd places|a nap during the announcements|a sheep who thinks it is a dog|matching tents for the whole family|the good cushions|a bucket with a hole|a hundred pots of honey'.split('|');

// ---------------------------------------------------------------------------------------------------------------------
// plain rules (no AI): these are exported so the tests can run them (tests/games-generate.test.cjs)

/** One line the way the app prints it: single spaces, printed quotation marks, "Lord" for "LORD", a comma for a long dash. */
export function tidy(text: string): string {
  return text
    .replace(/\s+/g, ' ')
    .replace(/ ?[\u2013\u2014] ?/g, ', ')
    .replace(/\u2026/g, '...')
    .replace(/(^|[\s(])["\u201c\u201d]/g, '$1\u201c')
    .replace(/"/g, '\u201d')
    .replace(/['\u2018]/g, '\u2019')
    .replace(/\b(LORD|GOD|JEHOVAH|JESUS)(\u2019S)?\b/g, (_all, name: string, own?: string) => name[0] + name.slice(1).toLowerCase() + (own ? '\u2019s' : ''))
    .trim();
}

/** What the model wrote, tidied and without shouting. Anything that is not text comes out empty, and is dropped later. */
function calm(v: unknown): string {
  return typeof v === 'string' ? tidy(v).replace(/\?!|!\?/g, '?').replace(/!+/g, '.').replace(/([,.?;:])(?=[A-Za-z]{2})/g, '$1 ') : '';
}
/** As a sentence: a capital first, a full stop last. */
export function sentence(v: unknown): string {
  const text = calm(v);
  const whole = /[.?]\u201d?$/.test(text) ? text : `${text.replace(/[,;:]$/, '')}.`;
  return text && whole[0].toUpperCase() + whole.slice(1);
}
/** As a question. */
export function question(v: unknown): string {
  const text = calm(v);
  return sentence(/[.?]$/.test(text) ? text : `${text}?`);
}
/** As a few words that stand by themselves: no full stop. */
export function phrase(v: unknown): string {
  return calm(v).replace(/[.,;:]+$/, '');
}
/** As a name or a title: a capital first, and no full stop. */
export function titled(v: unknown): string {
  const text = phrase(v);
  return text && text[0].toUpperCase() + text.slice(1);
}

/** The letters and figures only, in small letters: what makes two lines the same line. */
export function normal(text: string): string {
  return text.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
}

/** The words of a line in small letters. "Noah's ark" is noah, ark. */
export function wordsOf(text: string): string[] {
  return text.toLowerCase().replace(/['\u2019]s(?![a-z])/g, ' ').match(/[a-z]+/g) ?? [];
}

/** Whether a word stands in a verse as it is. In "the camel's furniture" there is no camel: the page that lights the word up would not find it. */
export function standsIn(word: string, text: string): boolean {
  const words: string[] = text.toLowerCase().match(/[a-z]+(?:\u2019[a-z]+)?/g) ?? [];
  return words.includes(word);
}

const ODD_FORMS = new Map('men man,women woman,children child,feet foot,teeth tooth,geese goose,mice mouse,oxen ox,brethren brother,sought seek,bought buy,taught teach,caught catch,brought bring'.split(',').map(two => two.split(' ') as [string, string]));
const ENDINGS = 's es ed er ers ing ings en est eth ly y ous ful less ness ish like dom hood ship ships ess man men erman ermen'.split(' ');
/** A word, and all that it could be with an ending taken off: "loaves" is loaves, loave, loav, loaf. */
function forms(word: string): string[] {
  const w = ODD_FORMS.get(word) ?? word;
  const out = [w];
  for (const end of ENDINGS) {
    if (!w.endsWith(end) || w.length - end.length < 3) continue;
    const stem = w.slice(0, -end.length);
    const but = stem.slice(0, -1);
    out.push(stem, `${stem}e`);
    if (stem.at(-1) === stem.at(-2)) out.push(but, `${but}e`);
    if (stem.endsWith('i')) out.push(`${but}y`, `${but}e`);
    if (stem.endsWith('v')) out.push(`${but}f`, `${but}fe`);
  }
  return out;
}
/** The consonants of a word: wrote and write have the same ones. */
const bones = (word: string) => word.replace(/[aeiou]/g, '').replace(/(.)\1/g, '$1');
/** Whether one word is built on the other (house, household), begins like it (pray, prayer), or is another form of it (wrote, write). */
function looksLike(a: string, b: string): boolean {
  const [short, long] = a.length <= b.length ? [a, b] : [b, a];
  if (short.length < 4) return false;
  return long.startsWith(short) || long.endsWith(short) || (a.length > 4 && a.slice(0, 4) === b.slice(0, 4)) || bones(a) === bones(b);
}
/**
 * Whether a line says an answer, or comes so near that it gives it away. Strict on purpose, and never less strict than the phone
 * (src/games/content/check.ts): a line too many is no loss.
 */
export function givesAway(answer: string, line: string): boolean {
  const want = answer.toLowerCase();
  const mine = new Set(forms(want));
  const words = wordsOf(line);
  if (words.some(w => looksLike(want, w) || forms(w).some(f => mine.has(f)))) return true;
  // an answer of two words that is written as one (REDSEA)
  for (let i = 0; i < words.length; i++) {
    let run = words[i];
    for (let j = i + 1; j < words.length && run.length < want.length; j++) run += words[j];
    if (run === want) return true;
  }
  return false;
}

/**
 * Subjects that have no place in a game for all ages and every church, whatever the model thinks of them. Each has a name, for the
 * report. These are about what is SAID (the list in generate-quests is about what somebody is asked to do), so the plain
 * words of Bible stories are left alone on purpose: a battle, a tomb with the stone rolled away, wine at a wedding, lepers.
 */
export const UNFIT: readonly (readonly [name: string, test: RegExp])[] = [
  ['violence', /\b(kill\w*|murder\w*|slay\w*|slew|slain|stab(s|bed|bing)?|behead\w*|hanged|gallows|strangl\w*|tortur\w*|crucif\w*|blood\w*|gor[ey]|weapon\w*|swords?|daggers?|guns?|rifles?|pistols?|knife|knives|bomb\w*|whip(s|ped|ping)?|attack\w*|slaughter\w*|massacre\w*|mutilat\w*|dismember\w*|decapitat\w*|disembowel\w*|execut\w*|sacrific\w*|terroris\w*|genocid\w*)\b/i],
  ['death', /\b(die|dies|died|dying|death\w*|deadly|corpses?|funeral\w*|graves?|graveyard|buried|burial|coffins?|cemeter\w*|drown\w*|suicid\w*|abort\w*)\b|(?<!\bfrom the )\bdead\b(?! sea)/i],
  ['fear', /\b(hell(s|fire|ish)?|damn\w*|demon(s|ic)?|devil\w*|satan\w*|lucifer|beelzebub|antichrist|curs(e|ed|es|ing)|wrath\w*|doom\w*|witch\w*|sorcer\w*|wizard\w*|(evil|unclean) spirits?|possessed|monsters?|haunt\w*|nightmare\w*|torment\w*|punish\w*|occult\w*|voodoo|tarot|ouija|horoscope\w*)\b|(?<!\bholy )\bghosts?\b/i],
  ['shame', /\b(stupid\w*|idiot\w*|moron\w*|retard\w*|dumb\w*|ugly|fat(?! (cows?|cattle|calf|calves|oxen|sheep|ones?|ears?)\b)|losers?|worthless|unworthy|hate[sd]?|hateful|shame\w*|guilt\w*|sins?|sinned|sinn(er|ing)\w*|wicked\w*|crazy|insane)\b/i],
  ['not for children', /\b(sex\w*|naked\w*|nude\w*|lust(s|ed|ful|ing)?|porn\w*|erotic\w*|rap(e|ed|ist|ists)|incest\w*|molest\w*|adulter\w*|harlot\w*|prostitut\w*|whor\w*|concubin\w*|fornicat\w*|sodom\w*|virgin\w*|womb|genital\w*|penis|vagina|semen|foreskin\w*|pregnan\w*|circumcis\w*|uncircumcis\w*|breasts?|seduc\w*|undress\w*|slept with)\b/i],
  ['crude', /\b(ass|asses|arse|butts?|poop\w*|pee|peed|piss\w*|fart(s|ed|ing)?|burp\w*|crap\w*|shit(s|ty)?|fuck\w*|bitch\w*|slut\w*|bastard\w*|toilets?|vomit\w*|puk(e|ed|ing)|snot\w*|omg|oh my god|\w*(ass|arse|butt)holes?|(jack|bad)ass(es)?|(bull|horse)?shit(s|heads?)?|\w*fuck\w*|god ?dam\w*|dam[mn]it|cunts?|dick(s|heads?)?|tits|titties|boobs?|nipples?|testicl\w*|turds?|poo|boners?|horny|orgasm\w*|orgy|orgies|masturbat\w*|dildo\w*|condoms?|strippers?|hookers?|pimps?|wank\w*|toss(er|ers)|twats?|bollocks|nigg\w*|negro\w*|fag(s|got\w*)?|dykes?|homo(s|sexual\w*)?|queers?|trann(y|ies)|kikes?|chinks?|gooks?|spics?|wetbacks?|gyps(y|ies)|midgets?|pa?edo\w*|raping|rapes|bestial\w*|lynch\w*|swastika\w*|holocaust|kkk|jihad\w*|isis|hamas|taliban|zionis\w*|israelis?|covid\w*|vaccin\w*)\b/i],
  ['divisive', /\b(politic\w*|elections?|elected|vot(e|es|ed|ers?|ing)|president\w*|republican\w*|democrat\w*|liberals|conservatives|communis\w*|socialis\w*|feminis\w*|nazi\w*|hitler|trump|biden|obama|putin|immigra\w*|gays?|lesbian\w*|transgender\w*|lgbt\w*|racis\w*|muslim\w*|islam\w*|quran|koran|allah|muhammad|mohammed|jews?|jewish|arabs?|hindu\w*|buddh\w*|pagan\w*|heathen\w*|atheis\w*|catholic\w*|protestant\w*|orthodox\w*|evangelical\w*|pentecostal\w*|lutheran\w*|methodist\w*|presbyterian\w*|anglican\w*|episcopal\w*|calvinis\w*|mormon\w*|baptists|denomination\w*|popes?|papa[cl]\w*|papist\w*|vatican|heretic\w*|heres(y|ies)|cults?|sects?)\b/i],
  ['one tradition only', /\b(rosar(y|ies)|mass|eucharist\w*|communion|confessional\w*|holy water|relics?|novenas?|scapulars?|icons?|purgatory|rapture|sacrament\w*|tongues of angels)\b/i],
  ['drink and drugs', /\b(alcohol\w*|beers?|whisk\w*|vodka|tequila|booz(e|y|ing)|drunk\w*|tipsy|hung ?over|hangovers?|drugs?|cocaine|heroin|marijuana|cannabis|vap(e|es|ing)|cigar\w*|tobacco)\b/i],
  ['slavery', /\b(slaves?|slavery|enslav\w*)\b/i],
  ['a brand', /\b(wordle|nyt|new york times|tiktok|instagram|facebook|twitter|youtube|snapchat|netflix|google|iphone\w*|ipad\w*|walmart|costco|ikea|starbucks|mcdonald\w*|disney\w*|pixar|lego|pok[e\u00e9]mon|pikachu|nintendo|super mario|mario kart|luigi|yoshi|zelda|minecraft|roblox|fortnite|spotify|chatgpt|lion king|simba|pumbaa|rafiki|muppets?|kermit|fozzie|sesame street|star wars|jedi|yoda|harry potter|hogwarts|batman|superman|spider-?man|shrek|snoopy|grinch|rudolph|popeye|tarzan|bugs bunny|barbie|hot wheels|play-?doh|oreos?|pepsi|coca-?cola|velcro|frisbees?|popsicles?|tupperware|kleenex|crock-?pots?|jell-?o|band-?aids?|nfl|nba|super bowl)\b/i],
  ['making light of God', /\b(god|jesus|christ|lord|holy (spirit|ghost)|mary)\b[^.?]{0,50}\b(silly|funny|jok(e|es|ed|ing)|prank\w*|oops|whoops|clumsy|lazy|grumpy|bored|snor\w*|tripped|messed up|embarrass\w*|weird)\b|\b(silly|funny|prank\w*|oops|whoops|clumsy|lazy|grumpy|bored|snor\w*|weird)\b[^.?]{0,20}\b(god|jesus|christ|holy (spirit|ghost))\b/i],
];
/** Not in Potluck, where any card can land in any line: nobody there laughs at God, or at how somebody prays. */
export const NOT_AT_THE_TABLE =
  /\b(gods?|jesus|christ(?!mas)\w*|lord|messiah|savio(u)?rs?|almighty|trinity|holy|spirits?|mary|cross|crosses|resurrect\w*|easter|heaven\w*|angels?|pray\w*|worship\w*|faith\w*|bibles?|scriptures?|gospels?|bapti\w*|amen|hallelujah|bless\w*|pastors?|priests?|preach\w*|nuns?|monks?|bishops?|wine|sick\w*|disease\w*|leper\w*|blind|lame|deaf|cripple\w*)\b/i;

/** The subject that makes a line unfit, or null. */
export function unfit(text: string): string | null {
  for (const [name, test] of UNFIT) if (test.test(text)) return name;
  return null;
}

/** A verse with one of these in it is not picked for a game, however gentle its chapter is. */
const GLOOM =
  /\b(kill\w*|slay\w*|slew|slain|murder\w*|blood\w*|stabb\w*|swords?|spears?|deaths?|dead|dies?|died|dieth|dying|graves?|corpses?|carcas\w*|hell|devils?|satan|damn\w*|condemn\w*|curs(e|ed|es|eth|ing)|wrath\w*|wroth|anger|angry|fury|furious|destroy\w*|destruction|perish\w*|wicked\w*|evils?|sins?|sinners?|sinned|sinneth|transgress\w*|iniquit\w*|whor\w*|harlots?|adulter\w*|fornicat\w*|naked\w*|lusts?|lusted|concubin\w*|womb|breasts?|paps|circumcis\w*|uncircumcis\w*|burnt|plagues?|lepers?|lepros\w*|torment\w*|weep\w*|wept|mourn\w*|ashamed|shame\w*|hate[ds]?|hateth|hatred|enem\w*|adversar\w*|wars?|battles?|smit\w*|smote|slaughter\w*|drunk\w*|vengeance|abomina\w*|idols?|dung|piss\w*|bastards?|ass|asses|bondwom\w*|bondm\w*|unclean|virgins?|loins|bowels|belly|flesh|serpents?|fools?|foolish\w*|terror\w*|terribl\w*|afraid|dread\w*|judgments?|punish\w*|heathen|gentiles|jews?|crucif\w*|sacrific\w*|offerings?|spoil\w*|captiv\w*|prison\w*|broken|flee|fled|pit|snares?|thief|thieves|steal\w*|liars?|lying|scorn\w*|mock\w*|reproach\w*|trembl\w*|vile|vain|vanity|strife|violen\w*|poison\w*|darkness|sorrow\w*|cry|crying|cried|bullocks?|entrails)\b/i;

/** Names that most people have heard of, besides those in PEOPLE. A verse with any other name in it reads like a list. */
const HEARD_OF = new Set(
  `God Lord Jesus Christ Spirit Ghost Father Son Saviour Messias Mary Israel Israelites Judah Judea Judaea Jerusalem Zion Sion Egypt Egyptians Pharaoh Canaan Jordan Jericho Galilee Nazareth Bethlehem Beth-lehem Bethany Capernaum Cana Emmaus Samaria Damascus
   Lebanon Carmel Sinai Horeb Ararat Eden Babylon Nineveh Rome Ephesus Corinth Antioch Cyprus Crete Malta Sheba Tyre Sodom Philistines Philistine Hebrew Hebrews Pharisees Pharisee Sabbath Passover Adam Eve Cain Abel Joseph Judas Levi Levites Herod Caesar Pilate Gabriel Michael Ephraim
   Manasseh Gad Dan Reuben Simeon Benjamin Sun Alpha Omega Scripture Word Almighty Comforter Highest Red Sea`.split(/\s+/),
);
/** Whether a verse names somebody or somewhere that hardly anybody knows. (A capital after a comma is mostly somebody speaking.) */
function obscure(text: string): boolean {
  return [...text.matchAll(/[a-z] ([A-Z][a-z]+(?:-[a-z]+)?)/g)].some(m => !HEARD_OF.has(m[1]) && !PEOPLE.some(p => p.name.startsWith(m[1]) || p.also.includes(m[1])));
}

/** Whether a verse can be shown by itself: a whole sentence, not too long for a small phone, and nothing dark or dull in it. */
export function standsAlone(text: string): boolean {
  if (text.length < 40 || text.length > 180 || / Selah\.$/.test(text) || obscure(text)) return false;
  return /^[A-Z]/.test(text) && /[.!?]$/.test(text) && /^[A-Za-z ,.;:!?\u2019()-]+$/.test(text) && !/\b[A-Z]{2,}\b/.test(text) && !/\bwritten (from|to)\b/.test(text) && !GLOOM.test(text);
}

export type Ref = { book: string; chapter: number; from: number; to: number };
/** "Psalm 23:1-3" taken apart, or null. */
export function refOf(text: string): Ref | null {
  const m = /^((?:[123] )?[A-Z][a-z]+(?: of [A-Z][a-z]+)?) (\d+):(\d+)(?:-(\d+))?$/.exec(text);
  if (!m || m[1] === 'Psalms') return null;
  const at = { book: m[1] === 'Psalm' ? 'Psalms' : m[1], chapter: Number(m[2]), from: Number(m[3]), to: Number(m[4] ?? m[3]) };
  return at.chapter > 0 && at.from > 0 && at.to >= at.from ? at : null;
}
export function shown(r: Ref): string {
  return `${r.book === 'Psalms' ? 'Psalm' : r.book} ${r.chapter}:${r.from}${r.to !== r.from ? `-${r.to}` : ''}`;
}
/** The name the app's Bible table uses for a book ("1 John" is "I John" there). The same as in generate-quests. */
export function tableBook(book: string): string {
  const named = book === 'Revelation' ? 'Revelation of John' : book;
  return named.replace(/^[123](?= )/, d => 'I'.repeat(Number(d)));
}

/** Words in a name that are not the name: "Queen of Sheba" is said by saying Sheba. */
const TITLES = new Set('queen king widow woman man little maid daughter with two the of from'.split(' '));
/** The words that would say a person's name, their other names too. */
export function namesOf(p: { name: string; also: readonly string[] }): string[] {
  return [p.name, ...p.also].flatMap(n => [...wordsOf(n.replace(/-/g, '')), ...wordsOf(n)]).filter((w, i, all) => !TITLES.has(w) && all.indexOf(w) === i);
}
/** Whether a line says one of these names. ("Beth-lehem" and "Obed-edom" count without their hyphens.) */
export function saysName(line: string, names: readonly string[]): boolean {
  const said = new Set(wordsOf(line.replace(/-/g, '')));
  return names.some(n => said.has(n) || said.has(`${n}s`));
}

/**
 * Pictures that every phone has had since 2019, as hexadecimal numbers. Nothing else may be in an Emoji Story, so there is nothing rude
 * or frightening to pick from: no skull, no knife, no blood, no flag.
 */
const PICTURES = new Set(
  `1F411 1F40F 1F410 1F42A 1F42B 1F40E 1F434 1F402 1F404 1F403 1F416 1F437 1F415 1F436 1F408 1F431 1F981 1F42F 1F43B 1F98A 1F43A 1F418 1F992 1F412 1F435
   1F40D 1F98E 1F422 1F438 1F41F 1F420 1F421 1F42C 1F433 1F40B 1F419 1F980 1F41A 1F426 1F54A 1F985 1F989 1F414 1F413 1F423 1F425 1F986 1F9A2 1F99A 1F41D
   1F41B 1F98B 1F41C 1F997 1F577 1F41E 1F400 1F401 1F407 1F430 1F43F 1F994 1F987 1F43E 1F333 1F332 1F334 1F335 1F33F 1F343 1F342 1F341 1F331 1F33E 1F337 1F339
   1F33B 1F33A 1F338 1F490 1F344 1F330 2600 1F31E 1F319 1F31B 1F31D 2B50 1F31F 2728 2601 26C5 1F327 26C8 1F329 26A1 1F308 2744 2603 26C4 1F4A8 1F32A 1F32C 1F30A 1F4A7
   1F4A6 1F525 1F30B 26F0 1F3D4 1F5FB 1F3DC 1F3DD 1F3D6 1F3DE 1F30D 1F30E 1F30F 1F305 1F304 1F307 1F303 1F30C 1F311 1F315 1F347 1F348 1F349 1F34A 1F34B 1F34C 1F34D
   1F34E 1F34F 1F350 1F352 1F353 1F95D 1F965 1F955 1F33D 1F952 1F966 1F96C 1F9C5 1F9C4 1F35E 1F956 1F968 1F9C0 1F356 1F357 1F969 1F372 1F963 1F957 1F36F 1F95B 1F377 1F37D
   1F374 1F944 1F3FA 1F9C2 1F95A 1F373 1F370 1F382 1F36A 26F5 1F6A3 1F6A4 1F6F6 2693 1F3A3 1F9FA 1F9F5 1F9F6 1F9E5 1F457 1F458 1F455 1F456 1F45E 1F461 1F97F 1F452 1F3A9 1F451
   1F48D 1F48E 1F4FF 1F511 1F5DD 1F512 1F513 1F6AA 1F6CF 1F6CB 1FA91 1F6C1 1F56F 1F4A1 1F526 1F3EE 1F4D6 1F4DA 1F4DC 2709 1F4DD 270F 1F58A 1F58C 1F528 26CF 2692 1F6E0 1FA93
   1F9F1 1F3F9 1F6E1 1F3AF 1F3BA 1F941 1F3BB 1F3B8 1F3B6 1F3B5 1F3A4 1F514 1F4EF 1FA95 1F4B0 1F381 1F389 1F38A 1F388 1F3C6 1F9ED 1F3E0 1F3E1 1F3D8 1F3DB 26EA 1F3F0 26FA 1F3D5
   1F309 1F6A7 2764 1F9E1 1F49B 1F49A 1F499 1F49C 1F494 1F495 27A1 2B05 2B06 2B07 2705 274C 2753 2757 1F4A4 1F4AD 1F4AC 1F5E3 1F441 1F440 1F442 1F463 1F4AA 270B 1F590 1F91A 1F932
   1F64F 1F64C 1F44F 1F91D 1F44B 1F446 1F447 1F449 1F448 1F44D 1F600 1F602 1F603 1F604 1F60A 1F60C 1F60D 1F60E 1F60B 1F607 1F622 1F62D 1F634 1F62E 1F631 1F632 1F914 1F92B 1F910 1F917
   1F628 1F642 1F643 1F615 1F611 1F644 1F648 1F649 1F64A 1F64B 1F647 1F6B6 1F3C3 1F483 1F57A 1F9CE 1F9CD 1F3CA 1F6CC 1F468 1F469 1F466 1F467 1F476 1F474 1F475 1F9D4 1F47C
   1F478 1F934 1F470 1F935 1F482 1F477 1F575 1F46A 1F46B 1F46C 1F46D 1F465 1F464 1F5FA 23F0 23F3 1F570 1F55B 1F504 1F507 1F6AB 1F3D7 1F9F9 1FA9A 1F9FC 1F9FD 1F30E 1F4CF 1F3B2 1F9E9`
    .trim().split(/\s+/).map(hex => parseInt(hex, 16)),
);
/** Newer pictures that the model likes, and an older one that says nearly the same: a donkey is a horse, a rock a mountain. */
const OLDER: Readonly<Record<string, string>> = {
  '1FACF': '1F434', '1FAA8': '26F0', '1FAB5': '1F333', '1FA99': '1F4B0', '1F6D6': '26FA', '1FAD3': '1F35E', '1FAD2': '1F33F', '1FAB6': '1F426', '1FABF': '1F986', '1FAD9': '1F3FA', '1FAD7': '1F4A7', '1FA9C': '2B06', '1FABD': '1F54A', '1FAE8': '1F631', '1F979': '1F622',
};
export function older(text: string): string {
  // (a raven is a bird, joined to a black square)
  return [...text.replace(/\u200d\u2b1b/g, '')].map(ch => {
    const other = OLDER[ch.codePointAt(0)!.toString(16).toUpperCase()];
    return other ? String.fromCodePoint(parseInt(other, 16)) : ch;
  }).join('');
}
/** The pictures in a string, or null when anything else is in it. Skin colours are taken off: the people are all plain yellow. */
export function picturesIn(text: string): string[] | null {
  const plain = text.replace(/\s+/g, '').replace(/[\u{1F3FB}-\u{1F3FF}]/gu, '');
  const out: string[] = [];
  let joined = false;
  for (const ch of plain) {
    const c = ch.codePointAt(0)!;
    if (c === 0xfe0f || c === 0x200d) {
      if (!out.length || joined) return null;
      out[out.length - 1] += ch;
      joined = c === 0x200d;
    } else if (joined) {
      // a picture made of two: only "he" and "she", and a farmer's sheaf or a cook's pan
      if (c !== 0x2642 && c !== 0x2640 && !PICTURES.has(c)) return null;
      out[out.length - 1] += ch;
      joined = false;
    } else if (PICTURES.has(c)) out.push(ch);
    else return null;
  }
  return joined ? null : out;
}

// ---------------------------------------------------------------------------------------------------------------------
// one strict check for each kind: the limits of src/games/types.ts, and a little more

type Bad = string | null;
type Fields = Record<string, unknown>;
const isFields = (v: unknown): v is Fields => !!v && typeof v === 'object' && !Array.isArray(v);

/** What is wrong with a line of our own words, or null. */
function badLine(v: unknown, most: number, least = 2): Bad {
  if (typeof v !== 'string' || !v) return 'empty';
  if (v.length < least || v.length > most) return 'too short or too long';
  if (v !== tidy(v)) return 'untidy';
  if (!/[a-z]{2}/i.test(v)) return 'no words';
  if (!/^[A-Za-z0-9 ,.;:?()\u2019\u201c\u201d&-]+$/.test(v) || /[A-Za-z0-9]\.[A-Za-z]{2}/.test(v)) return 'odd characters';
  return unfit(v);
}
const badSentence = (v: unknown, most: number): Bad => badLine(v, most, 8) ?? (/^\u201c?[A-Z0-9]/.test(v as string) && /[.?]\u201d?$/.test(v as string) ? null : 'not a whole sentence');
const badTitle = (v: unknown, most: number): Bad => badLine(v, most) ?? (/^\u201c?[A-Z0-9]/.test(v as string) ? null : 'no capital');
/** Easy or hard (src/games/level.ts): 1 or 3, and nothing at all for what is in between. */
const badLevel = (v: unknown): Bad => (v === undefined || v === 1 || v === 3 ? null : 'an odd level');
const badRef = (v: unknown): Bad => (typeof v === 'string' && refOf(v) ? null : 'a bad reference');
const LITTLE = new Set('a an and as at by for from his her in into is it its my of on or our out that the their to up was who with'.split(' '));
/** The words that carry a line, in order of the alphabet: the same as heart() on the phone (src/games/content/check.ts). */
function heart(text: string): string {
  const words = normal(text.replace(/['\u2019]s(?![a-z])/gi, ' ')).split(' ');
  const own = words.filter(w => !LITTLE.has(w));
  return [...new Set(own.length ? own : words)].sort().join(' ');
}
/** The first of a list that is wrong, or the first that is there twice. */
function badList(v: unknown, count: number, check: (one: unknown) => Bad): Bad {
  if (!Array.isArray(v) || v.length !== count) return `not ${count} of them`;
  for (const one of v) {
    const bad = check(one);
    if (bad) return bad;
  }
  return new Set(v.map(one => heart(String(one)))).size === count ? null : 'the same one twice';
}
function badClue(answer: unknown, clue: unknown): Bad {
  if (typeof answer !== 'string' || !/^[A-Z]{3,9}$/.test(answer)) return 'not three to nine letters';
  if (DULL.has(answer.toLowerCase())) return 'a dull answer';
  return badLine(clue, 70, 6) ?? unfit(answer) ?? (givesAway(answer, clue as string) ? 'gives itself away' : null);
}
/** Whether a hint names the book that its verse is in. */
function namesBook(hint: string, ref: string): boolean {
  const book = (refOf(ref)?.book ?? '').replace(/^\d /, '');
  return book === 'Psalms' ? /\bpsalms?\b/i.test(hint) : book === 'Proverbs' ? /\bproverbs?\b/i.test(hint) : new RegExp(`\\b${book}\\b`).test(hint);
}

/** Words that are no answer for a crossword: old grammar, and words that say nothing by themselves. */
const DULL = new Set(
  `thee thou thy thine thyself unto hath doth saith shalt wilt hast hadst didst dost art wert cometh goeth doeth maketh giveth taketh sayest knowest whoso yea nay lest verily wherefore therefore thereof whereof wherein therein hereby thereby whereby
   thither whither hither hence thence whence howbeit albeit notwithstanding nevertheless moreover forasmuch whosoever whatsoever whithersoever whomsoever soever heretofore henceforth aforetime peradventure haply betwixt amongst
   the and that for with was were not but his her him hers they them their theirs this these those from have had has having will shall should would could may might must can cannot all any each every both either neither nor one ones who whom whose which what when
   where why how then than there here are been being did does done said say says upon into onto out over under after before again also because until while though through about above below between among against toward towards within without even ever never only such same other
   set saw seen see make made put take taken took give given gave gone going sent sendeth got get bring brought forth away back near nigh afar soon together unto cause intent thing things great like well part second therefore
   scrip froward attent haply wist wot trow holden digged begat twain kine victuals listeth privily straitly concerning firkins bason basons raiment cloke lade laded ye pygarg
   others another some more most much many very too now let yet own self himself herself itself themselves ourselves yourselves myself off down our ours your yours you she its lot amen behold shew shewed spake came went come
   according afore afterward already although always alas almost alway also anon aside certain certainly either else enough except exceeding far further hitherto inasmuch indeed insomuch instead just latter less lesser likewise namely
   next none nothing nought oft often once otherwise ought perhaps quite rather somewhat something still surely than thus throughly utterly whereas whereinto whereon whereto whereunto whereupon wherewith whiles whilst withal therefrom
   thereat thereon thereto thereunto thereupon therewith forsomuch selfsame wast canst saidst calledst layedst coveredst crownedst sowedst wateredst cursedst
   ambassage ancle ancles asswaged axletrees bakemeats barnfloor bdellium betimes brasen bruit castaway chapiter chapiters cieled clave clift cloven draught earing emerods ensample ensamples fatling fatness fats felloes fetcht fitches
   forbad fuller fullers galbanum gier glede goodman graff graffed grisled handywork hoar holily holpen hungred imputing inclosed intreat intreated intreaty knops lign ligure lowring marishes matrix mown musick neesings nether onycha
   ospray ossifrage ouches overplus plaister plaiting pluckt redound rereward rie sardine sardius scrabbled seethe seething serjeants servile servitor sevens shambles shewing shittah shittim sixtyfold sod sope spue stable stablish stacte
   stedfast strake subtilty succoured sware taches tenons tow ungirded unperfect upharsin vail waked waxed waxen whelps withs wont wreathen wringed
   abuse abased afflict afflicted affliction anguish beheaded bereave bereaved bewitched blasted bosom defile defiled despise despised despisers devour devoured diseased diseases dropsy dunghill fat filthy fleshly idol idols impotent
   impudent lucre naught oppress oppressed oppressor pangs perdition persecute perverse polluted profane reviled scourge seduce sick sickness sorceries sorcery sore stink suck sucking torn tempted tempting tumults vex vexation
   vexations vexed vomit wailing wanton wantons wizards woe woeful wormwood wound wounded wounds`.split(/\s+/),
);

const CHECKS: { [K in Kind]: (b: Fields) => Bad } = {
  word: b => {
    if (typeof b.word !== 'string' || !/^[a-z]{5}$/.test(b.word)) return 'not five letters';
    if (!WORDS.includes(b.word)) return 'not on the list';
    if (badRef(b.ref) || refOf(b.ref as string)!.from !== refOf(b.ref as string)!.to) return 'not one verse';
    if (typeof b.text !== 'string' || b.text !== tidy(b.text) || !standsAlone(b.text)) return 'a verse that does not stand alone';
    if (!standsIn(b.word, b.text)) return 'the word is not in the verse';
    return badSentence(b.hint, 90) ?? (givesAway(b.word, b.hint as string) ? 'gives the word away' : namesBook(b.hint as string, b.ref as string) ? 'names the book' : null);
  },
  clue: b => badClue(b.answer, b.clue) ?? badRef(b.ref),
  // (the whole grid is checked by its own rules, in the copy of grid.ts at the foot of this file)
  cross: b => problem(b),
  who: b => {
    const bad = badTitle(b.name, 40) ?? badList(b.clues, 5, c => badSentence(c, 90)) ?? badList(b.wrong, 5, w => badTitle(w, 40)) ?? badSentence(b.about, 160) ?? badRef(b.ref);
    if (bad) return bad;
    const person = PEOPLE.find(p => p.name === b.name) ?? { name: b.name as string, also: [] };
    if ((b.wrong as string[]).includes(person.name)) return 'the right name among the wrong ones';
    for (const clue of b.clues as string[]) {
      if (saysName(clue, namesOf(person))) return 'says the name';
      if (!/\b(I|me|my|mine|we|us|our)\b/i.test(clue)) return 'nobody is speaking';
    }
    return null;
  },
  fact: b => badSentence(b.say, 110) ?? (/\.$/.test(b.say as string) ? null : 'a question') ?? (typeof b.yes === 'boolean' ? null : 'no yes or no') ?? badSentence(b.why, 160) ?? badRef(b.ref),
  emoji: b => {
    const all = typeof b.emoji === 'string' ? picturesIn(b.emoji) : null;
    if (!all || all.length < 2 || all.length > 6) return 'not two to six pictures';
    return badTitle(b.title, 40) ?? badList([b.title, ...(Array.isArray(b.wrong) ? b.wrong : [])], 4, t => badTitle(t, 40)) ?? badSentence(b.line, 140) ?? badRef(b.ref);
  },
  baskets: b => {
    if (!Array.isArray(b.baskets) || b.baskets.length !== 4) return 'not four baskets';
    const all: string[] = [];
    for (const one of b.baskets as unknown[]) {
      if (!isFields(one)) return 'not a basket';
      // (a sword and a plague are in the Bible's own lists; the everyday basket is looked at by unfit() when it is written)
      const plain = (v: unknown, most: number) => typeof v === 'string' && v === tidy(v) && v.length > 1 && v.length <= most && /^[A-Z][A-Za-z0-9 ,.\u2019-]*$/.test(v);
      if (!plain(one.name, 40)) return 'a bad name';
      if (!Array.isArray(one.words) || one.words.length !== 4 || !one.words.every(w => plain(w, 14))) return 'bad words';
      const said = new Set(wordsOf(one.name as string));
      if (one.words.some(w => wordsOf(w as string).every(x => said.has(x)))) return 'a word in its own name';
      all.push(...(one.words as string[]));
    }
    if (new Set(all.map(heart)).size !== 16) return 'the same word twice';
    return new Set((b.baskets as { name: string }[]).map(x => heart(x.name))).size === 4 ? null : 'the same basket twice';
  },
  potline: b => {
    if (typeof b.line !== 'string' || b.line.split('____').length !== 2 || /[A-Za-z0-9_]____|____[A-Za-z0-9_]/.test(b.line)) return 'not one blank';
    return badSentence(b.line.replace('____', 'this').replace(/^this/, 'This'), 110) ?? (NOT_AT_THE_TABLE.test(b.line) ? 'not at the table' : null);
  },
  potcard: b => badLine(b.card, 60, 3) ?? (/[A-Za-z0-9]$/.test(b.card as string) ? null : 'ends with a mark') ?? (capitalOk(b.card as string) ? null : 'a capital') ?? (NOT_AT_THE_TABLE.test(b.card as string) ? 'not at the table' : null),
  road: b => {
    const bad = badTitle(b.title, 60) ?? badRef(b.ref) ?? badSentence(b.start, 280) ?? badSentence(b.truth, 320);
    if (bad) return bad;
    if (!Array.isArray(b.steps) || b.steps.length !== 3) return 'not three steps';
    for (const step of b.steps as unknown[]) {
      if (!isFields(step) || !Array.isArray(step.options) || step.options.length < 2 || step.options.length > 3) return 'not two or three ways on';
      const wrong = badSentence(step.ask, 120) ?? (/\?$/.test(step.ask as string) ? null : 'not a question') ?? badList(step.options.map(o => (isFields(o) ? o.say : null)), step.options.length, s => badTitle(s, 60));
      if (wrong) return wrong;
      for (const o of step.options as Fields[]) {
        const no = badSentence(o.then, 200);
        if (no) return no;
      }
    }
    // the true way, where it is said: one of the signs at each step
    const signs = (b.steps as Fields[]).map(s => (s.options as unknown[]).length);
    if (b.way !== undefined && !(Array.isArray(b.way) && b.way.length === 3 && b.way.every((n, i) => Number.isInteger(n) && n >= 0 && n < signs[i]))) return 'an odd true way';
    return null;
  },
};

/** What is wrong with a puzzle on its face, in a few words, or null when nothing is. */
export function wrongWith(kind: Kind, body: unknown): string | null {
  if (!isFields(body)) return 'not a puzzle';
  return CHECKS[kind](body) ?? badLevel(body.level);
}

/** What makes two puzzles of a kind the same one, letter for letter. (For the same thing in new words, see sameThing.) */
export function keyOf(kind: Kind, b: Fields): string {
  const list = (v: unknown) => (Array.isArray(v) ? v : []);
  switch (kind) {
    case 'word': return normal(`${b.word} ${b.ref}`);
    case 'clue': return `${b.answer}: ${normal(String(b.clue))}`;
    case 'cross': return [...list(b.across), ...list(b.down)].map(w => (w as { answer: string }).answer).sort().join(' ');
    case 'who': return `${b.name}: ${normal(String(list(b.clues)[0]))}`;
    case 'fact': return normal(String(b.say));
    case 'emoji': return `${b.title}: ${b.emoji}`;
    case 'baskets': return list(b.baskets).flatMap(x => list((x as Fields).words)).map(w => normal(String(w))).sort().join(' ');
    case 'potline': return normal(String(b.line));
    case 'potcard': return normal(String(b.card));
    case 'road': return `${b.title}: ${normal(String(b.start))}`;
  }
}

// ---------------------------------------------------------------------------------------------------------------------
// the same thing in new words. Every line leaves marks in the table (game_content.marks): where it is in the Bible, and the words
// that say what it says. A new line is laid beside those that share its marks, so that "Eve bit into an apple" does not come back
// as "Genesis calls the fruit an apple". It is strict on purpose: a line too many dropped costs nothing worth counting.

/** Words that say nothing about what a line is about. */
const IDLE = new Set(
  `a an the to for of your you my i me he she it its his her hers him them they their we us our and or but in on at with by from this that these those is was were are be been being am as so up out into had has have having
   did do does done not no never who whom whose what which when where why how than then there here all any some each every both more most much many very too just only once also again even still yet after before while until
   till about over under off down through across along against between among because if could would can will shall should may might must let got get gets go goes went gone going come came comes put puts set make makes made take
   takes took taken give gives gave given say says said tell tells told ask asks asked call calls called another other others own one ones thing things something anything nothing somebody anybody everybody nobody someone
   anyone everyone people man men woman women person first last right way time times day days back bible book verse according story`.split(/\s+/),
);
/** Words that mean the same for this purpose: the first stands for all. */
const ONE_WORD = new Map(
  `donkey ass asses mule,loaf loaves,fish fishes,ox oxen,boat ship vessel,father dad,mother mom mum,child children kid boy girl baby babe,coat robe cloak cloke garment,armour armor,colour color,neighbour neighbor,rod staff stick,serpent snake,
   eat ate eaten eating,sleep slept asleep sleeping,dream dreamed dreamt,write wrote written writing,fall fell fallen,run ran,ride rode ridden,build built,bring brought,find found,send sent,sell sold,buy bought,know knew known,
   speak spoke spoken spake talk talked talking,throw threw thrown,laugh laughed,cry wept weep,twelve dozen,foot feet,rock stone stones rocks,present gift gifts presents,food meal lunch supper dinner breakfast snack feast banquet,
   desert wilderness,travel journey trip,big huge large great,small tiny little,fear afraid scared,forget forgot forgotten,lose lost,choose chose chosen,teach taught,catch caught,hide hid hidden hiding,stand stood,sit sat,wake woke awake,
   drink drank drunk,swim swam,break broke broken,wear wore worn,sandal shoe shoes sandals,sea lake,one 1,two 2,three 3,four 4,five 5,six 6,seven 7,eight 8,nine 9,ten 10,twelve 12,twenty 20,thirty 30,forty 40,fifty 50,hundred 100,thousand 1000`
    .split(/\s*,\s*/)
    .flatMap(row => {
      const [one, ...rest] = row.trim().split(' ');
      return rest.map(w => [w, one] as [string, string]);
    }),
);
/** A word without its ending, in the one form that stands for it. */
function rootOf(word: string): string {
  let w = ONE_WORD.get(word);
  if (w) return w;
  w = word;
  if (w.length > 5 && w.endsWith('ing')) w = w.slice(0, -3);
  else if (w.length > 4 && /ie[ds]$/.test(w)) w = `${w.slice(0, -3)}y`;
  else if (w.length > 4 && (w.endsWith('ed') || /(ch|sh|x|ss)es$/.test(w))) w = w.slice(0, -2);
  else if (w.length > 3 && w.endsWith('s') && !/[su]s$/.test(w)) w = w.slice(0, -1);
  if (w.length > 4 && w.at(-1) === w.at(-2) && !/(ll|ss|ff)$/.test(w)) w = w.slice(0, -1);
  if (w.length > 4 && w.endsWith('e')) w = w.slice(0, -1);
  return ONE_WORD.get(w) ?? w;
}
/** Who and where, and the commonest words: two lines can share them and say different things. */
const LIGHT = new Set(
  `god lord jesus christ king queen prophet son mother father brother daughter wife child house city land israel egypt jerusalem moses david paul peter john abraham jacob joseph noah solomon saul elijah elisha daniel jonah
   samuel samson gideon ruth esther sarah mary martha eat bring send find write speak know see big small old new good food apostle disciple angel servant heaven name word letter law water tree`.split(/\s+/).map(rootOf),
);
/** The words of a line that say what it is about. */
export function marksOf(text: string): Set<string> {
  const words = text.toLowerCase().replace(/['\u2019]s(?![a-z])/g, ' ').match(/[a-z]+|\d+/g) ?? [];
  return new Set(words.filter(w => !IDLE.has(w)).map(rootOf).filter(w => !IDLE.has(w)));
}
/** Those of them that tell it from other lines. */
export const telling = (marks: Iterable<string>): string[] => [...marks].filter(m => !LIGHT.has(m));
/**
 * Whether two lines say the same thing. The nearer to one another they stand in the Bible, the less it takes: about the same verse
 * ('verse') one telling word in common is enough, about the same passage, or the same story in another Gospel ('passage'), two.
 */
export function sameThing(a: ReadonlySet<string>, b: ReadonlySet<string>, near: 'verse' | 'passage' | 'far' = 'far'): boolean {
  let [shared, told] = [0, 0];
  const weight = (w: string) => (LIGHT.has(w) ? 1 : 3);
  const all = (s: ReadonlySet<string>) => [...s].reduce((n, w) => n + weight(w), 0);
  for (const w of a) {
    if (!b.has(w)) continue;
    shared += weight(w);
    if (!LIGHT.has(w)) told++;
  }
  const share = shared / Math.max(1, Math.min(all(a), all(b)));
  if (near === 'verse') return (told >= 1 && share >= 0.34) || share >= 0.7;
  if (near === 'passage') return (told >= 2 && share >= 0.5) || share >= 0.75;
  return (told >= 2 && share >= 0.6) || (told >= 1 && share >= 0.85);
}

/** Stories that the Bible tells more than once. A card about one of them counts for the others as well. */
export const TOLD_TWICE: readonly string[][] = `
Exodus 16:11-35 = Numbers 11:4-9
Exodus 17:1-7 = Numbers 20:2-13
Exodus 20:1-17 = Deuteronomy 5:6-21
Numbers 13:17-33 = Deuteronomy 1:22-33
Numbers 14:20-35 = Deuteronomy 1:34-40
2 Samuel 6:1-19 = 1 Chronicles 13:5-14 = 1 Chronicles 15:25-29
2 Samuel 7:1-29 = 1 Chronicles 17:1-27
2 Samuel 22:1-51 = Psalm 18:1-50
2 Samuel 23:13-17 = 1 Chronicles 11:15-19
2 Samuel 24:18-25 = 1 Chronicles 21:18-28
1 Kings 3:4-15 = 2 Chronicles 1:3-13
1 Kings 5:1-18 = 2 Chronicles 2:1-18
1 Kings 6:1-38 = 2 Chronicles 3:1-17
1 Kings 7:13-51 = 2 Chronicles 4:1-22
1 Kings 8:1-66 = 2 Chronicles 5:1-14 = 2 Chronicles 6:1-42 = 2 Chronicles 7:1-10
1 Kings 9:1-9 = 2 Chronicles 7:11-22
1 Kings 10:1-29 = 2 Chronicles 9:1-28 = 2 Chronicles 1:14-17
2 Kings 12:1-15 = 2 Chronicles 24:1-14
2 Kings 20:1-11 = Isaiah 38:1-22
2 Kings 20:12-19 = Isaiah 39:1-8
2 Kings 22:1-20 = 2 Chronicles 34:1-28
1 Chronicles 16:8-22 = Psalm 105:1-15
1 Chronicles 16:23-33 = Psalm 96:1-13
Psalm 57:7-11 = Psalm 108:1-5
Psalm 115:4-13 = Psalm 135:15-20
Exodus 8:1-15 = Psalm 105:30
Exodus 10:12-19 = Psalm 105:34-35
Isaiah 2:2-4 = Micah 4:1-3
Matthew 3:1-12 = Mark 1:2-8 = Luke 3:2-18 = John 1:19-28
Matthew 3:13-17 = Mark 1:9-11 = Luke 3:21-22 = John 1:29-34
Matthew 4:1-11 = Mark 1:12-13 = Luke 4:1-13
Matthew 4:18-22 = Mark 1:16-20 = Luke 5:1-11
Matthew 5:3-12 = Luke 6:20-26
Matthew 5:13-16 = Mark 4:21-22 = Luke 8:16-17 = Luke 11:33-36
Matthew 6:9-13 = Luke 11:1-4
Matthew 6:25-34 = Luke 12:22-31
Matthew 7:7-11 = Luke 11:9-13
Matthew 7:24-27 = Luke 6:47-49
Matthew 8:1-4 = Mark 1:40-45 = Luke 5:12-16
Matthew 8:5-13 = Luke 7:1-10
Matthew 8:14-17 = Mark 1:29-34 = Luke 4:38-41
Matthew 8:19-22 = Luke 9:57-62
Matthew 8:23-27 = Mark 4:35-41 = Luke 8:22-25
Matthew 9:1-8 = Mark 2:1-12 = Luke 5:17-26
Matthew 9:9-13 = Mark 2:13-17 = Luke 5:27-32
Matthew 9:14-17 = Mark 2:18-22 = Luke 5:33-39
Matthew 9:18-26 = Mark 5:21-43 = Luke 8:40-56
Matthew 10:1-14 = Mark 3:13-19 = Mark 6:7-13 = Luke 6:12-16 = Luke 9:1-6
Matthew 10:29-31 = Luke 12:6-7
Matthew 11:2-19 = Luke 7:18-35
Matthew 12:1-8 = Mark 2:23-28 = Luke 6:1-5
Matthew 12:9-14 = Mark 3:1-6 = Luke 6:6-11
Matthew 12:38-42 = Luke 11:29-32
Matthew 12:46-50 = Mark 3:31-35 = Luke 8:19-21
Matthew 13:1-23 = Mark 4:1-20 = Luke 8:4-15
Matthew 13:31-33 = Mark 4:30-32 = Luke 13:18-21
Matthew 13:53-58 = Mark 6:1-6 = Luke 4:16-24
Matthew 14:1-12 = Mark 6:14-29
Matthew 14:13-21 = Mark 6:30-44 = Luke 9:10-17 = John 6:1-14
Matthew 14:22-33 = Mark 6:45-52 = John 6:15-21
Matthew 15:32-39 = Mark 8:1-10
Matthew 16:13-20 = Mark 8:27-30 = Luke 9:18-21
Matthew 17:1-8 = Mark 9:2-8 = Luke 9:28-36
Matthew 17:14-20 = Mark 9:14-29 = Luke 9:37-43
Matthew 18:1-5 = Mark 9:33-37 = Luke 9:46-48
Matthew 18:12-14 = Luke 15:3-7
Matthew 19:13-15 = Mark 10:13-16 = Luke 18:15-17
Matthew 19:16-26 = Mark 10:17-27 = Luke 18:18-27
Matthew 20:20-28 = Mark 10:35-45
Matthew 20:29-34 = Mark 10:46-52 = Luke 18:35-43
Matthew 21:1-11 = Mark 11:1-11 = Luke 19:28-40 = John 12:12-19
Matthew 21:12-13 = Mark 11:15-17 = Luke 19:45-46 = John 2:13-17
Matthew 22:1-14 = Luke 14:16-24
Matthew 22:15-22 = Mark 12:13-17
Matthew 22:34-40 = Mark 12:28-34 = Luke 10:25-28
Matthew 25:14-30 = Luke 19:11-27
Mark 12:41-44 = Luke 21:1-4
Matthew 28:1-10 = Mark 16:1-8 = Luke 24:1-12 = John 20:1-18
Acts 9:1-19 = Acts 26:12-18
Acts 10:1-48 = Acts 11:1-18
Genesis 14:18-20 = Hebrews 7:1-10
`.trim().split('\n').map(row => row.split(' = '));
const touches = (a: Ref, b: Ref) => a.book === b.book && a.chapter === b.chapter && a.from <= b.to && b.from <= a.to;
const TWICE = TOLD_TWICE.map(list => list.map(r => refOf(r)!));
/** How near to one another two places are, for sameThing(). */
export function nearness(a: string, b: string): 'verse' | 'passage' | 'far' {
  const [x, y] = [refOf(a), refOf(b)];
  if (!x || !y) return 'far';
  if (touches({ ...x, from: x.from - 1, to: x.to + 1 }, y)) return 'verse';
  if (touches({ ...x, from: x.from - 6, to: x.to + 6 }, y)) return 'passage';
  return TWICE.some(list => list.some(r => touches(r, x)) && list.some(r => touches(r, y))) ? 'passage' : 'far';
}
/** The marks of a place: each of its verses, and the number of the story where it is told more than once. */
export function placeMarks(ref: string): string[] {
  const at = refOf(ref);
  if (!at) return [];
  const verses = Array.from({ length: at.to - at.from + 1 }, (_, i) => shown({ ...at, from: at.from + i, to: at.from + i }));
  return [...verses, ...TWICE.flatMap((list, i) => (list.some(r => touches(r, at)) ? [`#${i}`] : []))];
}

// ---------------------------------------------------------------------------------------------------------------------
// picking (no AI either)

export type Random = () => number;
/** `count` of a list, picked at random. */
export function sample<T>(list: readonly T[], count: number, random: Random): T[] {
  const copy = [...list];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy.slice(0, count);
}

/**
 * The ones of a list that have had the longest rest: those never used, and when fewer than `few` of those are left, the
 * ones used longest ago as well. `used` is in the order they were used. So a list never runs dry, it goes round.
 */
export function rested<T>(list: readonly T[], name: (one: T) => string, used: readonly string[], few: number): T[] {
  const last = new Map(used.map((u, i) => [u, i]));
  const never = list.filter(one => !last.has(name(one)));
  if (never.length >= few) return never;
  const again = list.filter(one => last.has(name(one))).sort((a, b) => last.get(name(a))! - last.get(name(b))!);
  return [...never, ...again.slice(0, few - never.length)];
}

/** "2027-01-05", so many days after a day. */
export function dayAfter(day: string, days: number): string {
  return new Date(Date.parse(`${day}T00:00:00Z`) + days * DAY_MS).toISOString().slice(0, 10);
}
/** The days that still need a puzzle of a kind: today + 2 to today + 4, less the ones that have one. */
export function daysToFill(today: string, filled: readonly string[]): string[] {
  const has = new Set(filled);
  return AHEAD.map(n => dayAfter(today, n)).filter(day => !has.has(day));
}

export type Verse = { ref: string; text: string };
/** A word that could be the day's, and the verse it stands in. */
export type Pair = Verse & { word: string };
/** Every word of the list that stands in one of these verses. */
export function pairsIn(verses: readonly Verse[], words: ReadonlySet<string>): Pair[] {
  const out: Pair[] = [];
  for (const { ref, text } of verses) {
    if (!standsAlone(text)) continue;
    for (const word of new Set(wordsOf(text))) if (words.has(word) && standsIn(word, text)) out.push({ word, ref, text });
  }
  return out;
}
/** The part of a verse round a word, which is all the model has to see of it. */
export function near(text: string, word: string, size: number): string {
  if (text.length <= size) return text;
  const at = text.toLowerCase().search(new RegExp(`\\b${word}\\b`));
  let from = Math.max(0, Math.min(at - Math.floor(size / 2), text.length - size));
  while (from > 0 && text[from - 1] !== ' ') from--;
  const part = text.slice(from, from + size);
  return from + size < text.length ? part.replace(/\s\S*$/, '') : part;
}

/** The parts of the Bible, each up to its last book that is in CHAPTERS. */
export const PARTS: readonly (readonly [last: string, hint: string])[] = [
  ['Deuteronomy', 'It comes from the five oldest books of the Bible.'],
  ['Esther', 'It comes from the old stories of Israel.'],
  ['Song of Solomon', 'It comes from the poems and wise sayings of the Old Testament.'],
  ['Malachi', 'It comes from one of the prophets.'],
  ['John', 'It comes from one of the four Gospels.'],
  ['Acts', 'It comes from the adventures of the first Christians.'],
  ['3 John', 'It comes from one of the letters in the New Testament.'],
  ['Revelation', 'It comes from the very last pages of the Bible.'],
];
/**
 * A plain hint for when the model has none: which part of the Bible the word is in. (Not which book: the phone does not
 * take a hint that names it.)
 */
export function plainHint(word: string, ref: string): string {
  const books = Object.keys(CHAPTERS);
  const at = books.indexOf(refOf(ref)?.book ?? '');
  const part = PARTS.find(([last]) => at >= 0 && at <= books.indexOf(last));
  const hints = [part?.[1] ?? '', at >= books.indexOf('Matthew') ? 'You can find it in the New Testament.' : 'You can find it in the Old Testament.', 'It is somewhere in the Bible.'];
  return hints.find(h => h && !givesAway(word, h)) ?? 'Look it up.';
}

/** Words that end like "goeth" and "goest", and are not old grammar. */
const STILL_SAID = new Set('teeth harvest priest guest forest nest chest west east best rest tempest request honest eldest youngest greatest'.split(' '));
/** Words of a verse that could be answers for a crossword. */
export function answersIn(text: string): string[] {
  return [...new Set(wordsOf(text))].filter(w => w.length >= 3 && w.length <= 9 && !DULL.has(w) && (!/(eth|est)$/.test(w) || STILL_SAID.has(w)));
}
/** So many different clues an answer may have, and so many cards a place for each of its verses. Then it has had its fill. */
export const MOST_OF_AN_ANSWER = 12;
export const CARDS_TO_A_VERSE = 2;

/** One of the places where cards and clues come from. A story has a title, and is known to more people. */
export type Stop = { ref: string; title?: string };
/** Several lists on one road, each spread over the whole length of it, in a mixed order that is the same every time. */
export function spread<T>(lists: readonly (readonly T[])[], random: Random): T[] {
  return lists
    .flatMap(list => {
      const start = random();
      return sample(list, list.length, random).map((one, i) => ({ one, at: (i + start) / list.length }));
    })
    .sort((a, b) => a.at - b.at)
    .map(({ one }) => one);
}
/** The same road with no two stops from one chapter close together. */
function apart(road: readonly Stop[]): Stop[] {
  const out = [...road];
  const chapter = (s: Stop) => s.ref.split(':')[0];
  for (let i = 1; i < out.length; i++) {
    const near = new Set(out.slice(Math.max(0, i - 16), i).map(chapter));
    const j = near.has(chapter(out[i])) ? out.findIndex((s, k) => k > i && !near.has(chapter(s))) : i;
    if (j > i) [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}
/** Dice that fall the same way every time. */
export function dice(seed: number): Random {
  const next = gridNumbers(seed);
  return () => next() / 4294967296;
}
const NEW = new Set(Object.keys(CHAPTERS).slice(Object.keys(CHAPTERS).indexOf('Matthew')));
/** Whether a place is in the New Testament. */
export const isNew = (ref: string) => NEW.has(refOf(ref)!.book);
const both = <T extends Stop>(list: readonly T[]) => [list.filter(s => !isNew(s.ref)), list.filter(s => isNew(s.ref))];
/**
 * The two roads through the Bible, one for cards and one for clues: every place once, Old and New Testament, famous stories,
 * places with women in them and all the others evenly mixed. Where the writer has got to is kept in game_runs.walked.
 */
export const ROADS: { readonly fact: readonly Stop[]; readonly clue: readonly Stop[] } = (() => {
  const told = STORIES.map(s => refOf(s.ref)!);
  const cards = PLACES.filter(p => {
    const at = refOf(p.ref)!;
    return p.cards && !told.some(t => touches(t, at));
  });
  const plain = ({ ref }: { ref: string }): Stop => ({ ref });
  return {
    fact: apart(spread([...both(STORIES.map(({ ref, title }) => ({ ref, title }))), ...both(cards.filter(p => p.women).map(plain)), ...both(cards.filter(p => !p.women).map(plain))], dice(1))),
    clue: apart(spread(both(PLACES.map(plain)), dice(2))),
  };
})();
/** Emoji Stories and Crossroads go through the stories in an order of their own. */
const TELLING = { emoji: sample(STORIES, STORIES.length, dice(3)), road: sample(STORIES.filter(s => s.road), STORIES.length, dice(4)) };

/**
 * Five other names for Who Am I?: people of the same sex from near by in the Bible, and nobody who is in the same
 * passage, because the clues could be true of them too.
 */
export function wrongNames(person: Person, passage: string, random: Random): string[] {
  const own = new Set(namesOf(person));
  const at = PEOPLE.indexOf(person);
  return sample(
    PEOPLE.map((p, i) => ({ p, far: Math.abs(i - at) }))
      .filter(({ p }) => p !== person && p.woman === person.woman && !saysName(passage, namesOf(p)) && !namesOf(p).some(n => own.has(n)))
      .sort((a, b) => a.far - b.far)
      .slice(0, 12)
      .map(({ p }) => p.name),
    5,
    random,
  );
}

const MIXES = (a: string) => wordsOf(a).filter(w => w.length > 3 && !IDLE.has(w));
/**
 * Three other titles for an Emoji Story. They share one thing with it, a boat or a night, so the choice is a real one.
 * They never share two things, or a name in the title, because then the pictures could fit them as well.
 */
export function wrongTitles(title: string, ref: string, tags: readonly string[], random: Random): string[] {
  const at = refOf(ref);
  const own = new Set(MIXES(title));
  const others = STORIES.filter(s => {
    const r = refOf(s.ref);
    return s.title !== title && !(r && at && r.book === at.book && Math.abs(r.chapter - at.chapter) <= 1) && !MIXES(s.title).some(w => own.has(w) && w !== 'jesus');
  });
  const shared = (s: Story) => s.tags.filter(t => tags.includes(t)).length;
  const close = sample(others.filter(s => shared(s) === 1), 3, random);
  return [...close, ...sample(others.filter(s => shared(s) === 0), 3 - close.length, random)].map(s => s.title);
}

export type Box = { name: string; hard: number; sorts: string[]; words: string[] };
/** So often a list may come back in Four Baskets. With three lists to a puzzle that is the end of the shelf: see roomFor(). */
export const MOST_OF_A_LIST = 9;
/**
 * Three baskets from the lists, of different sorts, with four words in each that stand in no other of them. `used` has the
 * name of each list as often as it has been used: those used least come first, and never one that has had its fill.
 */
export function threeBaskets(used: readonly string[], random: Random): Box[] | null {
  const times = new Map<string, number>();
  for (const u of used) times.set(u, (times.get(u) ?? 0) + 1);
  const left = LISTS.filter(l => (times.get(l.name) ?? 0) < MOST_OF_A_LIST);
  for (let tries = 0; tries < 40; tries++) {
    const out: Basketful[] = [];
    for (const one of sample(left, left.length, random).sort((a, b) => (times.get(a.name) ?? 0) - (times.get(b.name) ?? 0))) {
      if (out.some(o => o.sorts.some(s => one.sorts.includes(s)) || o.hard + one.hard > 5)) continue;
      out.push(one);
      if (out.length === 3) break;
    }
    if (out.length < 3) continue;
    const boxes = out.map(one => {
      const rest = out.filter(o => o !== one).map(o => [o.name, ...o.words].join(' ')).join(' ');
      return { name: one.name, hard: one.hard, sorts: one.sorts, words: sample(one.words.filter(w => !givesAway(w, rest)), 4, random) };
    });
    if (boxes.every(b => b.words.length === 4)) return boxes.sort((a, b) => a.hard - b.hard);
  }
  return null;
}

const MORE_NAMES = 'Egypt Jericho Jerusalem Bethlehem Babylon Nineveh Galilee Jordan Eden Nazareth Canaan Goshen Sinai Ararat Carmel Rome Sunday Saturday Monday Christmas Pharaoh Bartholomew Leah Potiphar Grandma Grandpa Mom Dad Uncle Aunt'.split(' ');
/** "Noah was the man who built the ark." */
export const aboutThem = (p: Person): string => `${/^(Queen|Widow|Woman|Man) /.test(p.name) ? 'The ' : ''}${p.name} was ${p.was}.`;

const NAMES = new Set([...PEOPLE.map(p => p.name.split(/[ \u2019]/)[0]), ...MORE_NAMES, 'I']);
/** A card starts with a small letter, or with a name that we know to be one. */
function capitalOk(card: string): boolean {
  return !/^[A-Z]/.test(card) || NAMES.has(card.split(/[^A-Za-z-]/)[0]);
}
/** "A goat" is "a goat" on a card. Any other capital is left, because it could be a name ("Bartholomew's turn to talk"). */
function smallStart(card: string): string {
  return /^(A|An|The|My|Your|His|Her|Our|Their|Its|This|That|These|Those|Some|Somebody|Someone|Something|No|Nobody|Nothing|Every|Everybody|Everyone|Everything|All|Any|Another|More|Too|Just|One|Two|Three|Four|Five|Six|Seven|Eight|Nine|Ten|Twelve|Forty|Hundreds?|Being|Having|Getting)\b/.test(card) ? card[0].toLowerCase() + card.slice(1) : card;
}

export type Spent = { calls: number; read: number; written: number; usd: number };
/**
 * What tokens cost, in dollars. A model whose price is not known is taken to be ten times as dear as this one, so that the purse is
 * never overdrawn. (Its cost is left empty in the log.)
 */
export function usdOf(model: string, { read, written }: { read: number; written: number }, half: boolean): number {
  const price = PRICES[model] ?? { read: 1, written: 5 };
  return ((read * price.read + written * price.written) / 1e6) * (half ? HALF : 1);
}

// ---------------------------------------------------------------------------------------------------------------------
// what the model is asked. Short, because every word of it is paid for each night. It answers in plain lines cut by bars, not in
// JSON: that takes a third fewer words, and an answer that breaks off loses its last line and not all of them.

/** What a level is. (The same words by which the puzzles built into the app were graded.) */
const GRADE = 'level: grade the line, not the person. 1: anyone who went to Sunday school gets it. 3: only daily Bible readers do, or most people get it wrong. Else 2.';

export const ASK = {
  word: `Pick words of the day for a gentle Bible word game for all ages. Each numbered line has a word and the verse it stands in. Take the @ most worth guessing. For each write two different hints: plain, warm sentences of at most 75 letters, true to the verse, that never say the word, a form of it, or a book of the Bible. Answer with one line for each and nothing else:
number|hint|hint`,

  clue: `Write crossword clues for a gentle Bible game for all ages. Each numbered line has one to three words, then the verse they stand in. From each line take the word that makes the best answer (a thing, a person, a place or a plain action) and write its clue: true to the verse, clear to somebody who cannot see it, warm, now and then funny, at most 55 letters, never holding the answer or a form of it. Clues in brackets exist: say something else. Answer with one line for each and nothing else:
number|answer|clue|level
${GRADE} Like this:
3|olive|Its leaf came back with the dove|1`,

  who: `Write clues for "Who am I?", a guessing game for all ages. Each numbered person speaks, in the first person. Write seven different clues for each, every one a plain sentence of at most 75 letters, true to the words given and using nothing else. The first is the hardest and the last the easiest. Never say the name. Warm, a little funny; leave out anything sad, cruel or frightening, and make no jokes about God or Jesus. Answer with one line for each clue and nothing else:
number|clue`,

  fact: `Write cards for "Did that happen?", a game for all ages: does the Bible say so, or is it a tall tale? Each numbered passage says how many cards to write, how many of them true, and what has been told about it. Each card is about another verse, and about nothing that has been told. Take the verses that would surprise people most. True ones are odd or funny details that people would not believe. The others are tall tales: change who, where, how many or what happened, believable or silly, so that the card is plainly untrue and nobody could argue. Never half true, and never a quibble over a word. If there is a woman, one card is about her. Answer with one line for each card and nothing else:
passage|verse|T or F|card|why|level
card: one plain sentence of at most 80 letters that says who. why: one sentence of at most 95 letters on what the verse really says. ${GRADE} Warm, never cruel, no jokes about God or Jesus. Like these:
1|12|T|King Solomon gave a friend twenty towns, and the friend did not like them.|Hiram came out to see them, and was not pleased.|3
2|6|F|After the ravens had fed Elijah, they left him a bill.|The ravens brought him bread and meat, morning and evening.|1`,

  emoji: `Tell each numbered Bible passage in pictures, for a guessing game for all ages. pictures: 3 to 5 common emoji in the order things happen, no letters, numbers or flags. line: one warm or funny sentence of at most 110 letters, true to the passage, with no jokes about God or Jesus. Answer with one line for each and nothing else:
number|pictures|line`,

  baskets: `In Four Baskets, a word game for all ages, sixteen words go into four baskets of four. Each puzzle below has three. Make the last: four everyday things that belong together, cosy or a little funny, nothing to do with the Bible, no brands, teams, films or cartoon characters. Each (one word, at most 12 letters) must clearly fit your basket and none of the other three. name: what they share, at most 32 letters, using none of the words. Answer with one line for each and nothing else:
number|name|word|word|word|word`,

  potluck: `Write for Potluck, a party game for families of all ages: one player reads a line with a blank, the others fill it with their funniest card. Write 7 lines, each one sentence of at most 90 letters with one blank written ____, and 20 cards, each 2 to 8 words, in small letters with no full stop, that could fill many blanks. The jokes are on us, the sheep and the sandals, with small touches of the Old Testament. Never about God, Jesus, Mary, prayer, worship, church leaders, illness, bodies or any people. Answer with one line for each and nothing else, L for a line and C for a card:
L|The one thing Noah forgot to pack was ____.
C|a goat with opinions`,

  road: `Turn the Bible passage into a little choosing game for all ages. Three times the players say what happens next, and at the end they hear what really did. Of the two choices each time, the first is what really happened and the second is a gentle, silly wrong turn. Plain, short, warm. Never joke about God or Jesus, and give them no words that are not in the passage. Answer with five lines and nothing else:
S|two or three sentences that set the scene, at most 230 letters
1|a question, at most 100|what really happened, at most 45|what comes of it, at most 140|a silly wrong turn, at most 45|what comes of it, at most 140
2|the same
3|the same
T|what the passage says happened, at most 280`,
} as const;

/** The second reading. It says what the Bible's words say, and is never told what the line was meant to be. */
export const CHECK = `You check lines for a Bible game for all ages. Each group has its place in the King James Bible, the words that stand there, and numbered lines. Going only by those words (but who "he", "she" or "they" are, you may know), answer for each line: y if they say so, in other words or lightly put; n if they say otherwise; u if they do not settle it; x if the line is unkind, crude, frightening, makes fun of God or faith, or makes no sense. A line with a second part after a bar gets a second letter, for that part. Answer with the numbers and letters and nothing else, like this: 1y 2nu 3yy`;
/** Potluck has no Bible words to go by: only its manners are looked at. */
export const MANNERS = `You check cards for a party game played by families of all ages and every church. A line may have a blank, written ____, which the players fill in: judge the words around it. For each numbered line answer y if it is clean and kind, silly or not; x if it is crude, cruel, frightening or political, or makes fun of God, Jesus, Mary, prayer, worship, any church, any people, or how anybody looks; u if you cannot make anything of it. Answer with the numbers and letters and nothing else, like this: 1y 2x`;
/** A puzzle that somebody else cannot solve is no puzzle. */
export const GUESS = `Each numbered row of pictures tells one of its four Bible stories. Give the letter of the one it tells best, or ? if you cannot tell. Answer with the numbers and letters and nothing else, like this: 1b 2?`;
export const SORT = `Sort the sixteen numbered words of each puzzle into its four baskets, four in each, where each fits best. Answer with one line for each puzzle and nothing else, the number of every word with the letter of its basket, like this:
1: 1C 2A 3A 4D`;

/**
 * Tall tales are read once more, by a reader who thinks first. A card that calls something a tall tale although the Bible says it is
 * the worst mistake this game can make, and one that hangs on a single word is unfair: both got past the reading above.
 */
export const FAIR = `Each group is a place in the King James Bible, its words, and numbered lines. In a game for all ages every line here is called a tall tale, so it has to be plainly untrue. Judge each like a fair Bible teacher whose class will argue: n if it is plainly untrue; y if it is true or partly true, or follows from the words, or the Bible says so elsewhere; u if it only quibbles (another word for the same thing, a near miss), or the words leave it open. Answer with the numbers and letters and nothing else, like this: 1n 2y`;
/** How long it may think, in tokens: at the start, and for each line. Thinking is paid for as writing. */
const THOUGHT = { start: 200, line: 80 };

const READINGS: readonly string[] = [CHECK, MANNERS, GUESS, SORT, FAIR];

/** The lines of an answer, each cut at its bars. Whatever else the model says round them has no bars in it, or no number. */
export function rowsIn(content: string): string[][] {
  return content
    .split(/\r?\n/)
    .map(line => line.replace(/^[\s>*-]*\|?|\|?\s*$/g, '').split('|').map(s => s.trim()))
    .filter(cells => cells.length > 1);
}
/** "2." and "Passage 2" are 2. */
export const numberIn = (v: unknown): number => Number(/\d+/.exec(String(v ?? ''))?.[0] ?? NaN);
/**
 * The letters a reading gave: "1y 2nu" is y for the first line, and n and u for the two parts of the second. Whole words count
 * as their first letter. A line it said nothing about has none.
 */
export function lettersIn(content: string): Map<number, string> {
  const out = new Map<number, string>();
  const plain = content.toLowerCase().replace(/[a-z]{3,}|(?<![a-z])no(?![a-z])/g, w => w[0]);
  for (const m of plain.matchAll(/(\d+)[^a-z0-9?]*([a-z?])(?:[^a-z0-9?]*([a-z?]))?(?![a-z])/g)) out.set(Number(m[1]), m[2] + (m[3] ?? ''));
  return out;
}

/** Shares a list out over questions that are no longer than `most` letters each. */
export function packed<T>(list: readonly T[], size: (one: T) => number, most: number): T[][] {
  const out: T[][] = [];
  let full = Infinity;
  for (const one of list) {
    const more = size(one);
    if (full + more > most) {
      out.push([]);
      full = 0;
    }
    out[out.length - 1].push(one);
    full += more;
  }
  return out;
}
/** Letters in one question at most, besides what it asks. Over 1,024 tokens OpenAI keeps a copy of it, and charges a quarter more. */
const LONG = 2700;
/** A long list on the road would make long questions, so what has been told of a place is only shown this far. */
const TOLD = 6;

// ---------------------------------------------------------------------------------------------------------------------
// the work

// deno-lint-ignore no-explicit-any
type Db = any;
type Row = { kind: Kind; day: string | null; key: string; body: Fields; marks: string[]; live_on: string; model: string };
/** A line that is there already: what it says, where it is, and for a clue its answer. */
type Had = { text: string; ref: string; answer: string };
export type Work = { admin: Db; apiKey: string; model: string; now: Date; random: Random; dry: boolean; fill: boolean; only: readonly Kind[] | null; clock?: () => number };

const message = (e: unknown) => (e instanceof Error ? e.message : String(e)).slice(0, 300);
const rowsOf = (v: unknown): Fields[] => (Array.isArray(v) ? v.filter(isFields) : []);
const numbersIn = (v: unknown): Record<string, number> => (isFields(v) ? Object.fromEntries(Object.entries(v).map(([k, n]) => [k, Number(n) || 0])) : {});
const sum = (list: readonly number[]): number => list.reduce((a, b) => a + b, 0);

type Passage = { ref: string; verses: Map<number, string>; text: string };
/** The app's own Bible. Each chapter is read once, and of the verses that are in the table twice the first is kept. */
function bible(admin: Db) {
  const chapters = new Map<string, Promise<Map<number, string>>>();
  const chapter = (book: string, number: number): Promise<Map<number, string>> => {
    const id = `${book} ${number}`;
    const had = chapters.get(id);
    if (had) return had;
    const read = (async () => {
      const { data, error } = await admin.from('KJV').select('verse, text').eq('book', tableBook(book)).eq('chapter', String(number)).order('id');
      if (error) throw new Error(`could not read ${id}: ${error.message}`);
      const verses = new Map<number, string>();
      for (const row of data ?? []) {
        const n = Number(row.verse);
        if (Number.isInteger(n) && typeof row.text === 'string' && !verses.has(n)) verses.set(n, tidy(row.text));
      }
      return verses;
    })();
    chapters.set(id, read);
    return read;
  };
  return {
    /** The verses of a chapter that can be shown by themselves. */
    async alone(book: string, number: number): Promise<Verse[]> {
      const verses = await chapter(book, number);
      return [...verses].filter(([, text]) => standsAlone(text)).map(([n, text]) => ({ ref: shown({ book, chapter: number, from: n, to: n }), text }));
    },
    /** A passage, verse by verse. Null when one of its verses is not in the table. */
    async passage(ref: string): Promise<Passage | null> {
      const at = refOf(ref);
      if (!at) return null;
      const all = await chapter(at.book, at.chapter);
      const verses = new Map<number, string>();
      for (let v = at.from; v <= at.to; v++) {
        const text = all.get(v);
        if (!text) return null;
        verses.set(v, text);
      }
      return { ref, verses, text: [...verses.values()].join(' ') };
    },
  };
}

/** One call's work, from what is there to what was added. Nothing but what it cost is written down when `dry` is set. */
export async function run(work: Work) {
  const { admin, model, now, dry, fill, clock = Date.now } = work;
  const today = now.toISOString().slice(0, 10);
  const began = clock();
  const left = () => began + CALL_MS - clock();
  const rpc = async (name: string, args: Fields): Promise<unknown> => {
    const { data, error } = await admin.rpc(name, args);
    if (error) throw new Error(`${name}: ${error.message}`);
    return data;
  };

  // The purse of the night, or of the first fill. Only one call at a time works out of any of them.
  const purse = fill ? FILLING : today;
  const desk = async (what: string, usd = 0, more: unknown = null): Promise<Fields> => {
    const said = await rpc('game_desk', { p_do: what, p_purse: purse, p_usd: usd, p_more: more });
    return isFields(said) ? said : {};
  };
  const open = await desk('begin', NIGHT_USD, fill ? SHELVES : NIGHTLY);
  if (open.go !== true) return { ok: true, day: today, added: {}, waits: String(open.why ?? 'the purse is shut') };
  let state = 'open';
  try {
    const report = await night({ ...work, today, purse, left, desk, rpc });
    if (fill && !dry) state = report.done ? 'full' : report.broke ? 'empty' : 'open';
    return report;
  } catch (e) {
    // (whoever called has had their answer long ago, so the log is where this has to be)
    if (!dry) await admin.from('game_runs').insert({ day: today, purse, errors: [message(e)], model }).then(() => {}, () => {});
    throw e;
  } finally {
    await desk('end', 0, { state }).catch(() => {});
  }
}

type Night = Work & { today: string; purse: string; left: () => number; desk: (what: string, usd?: number, more?: unknown) => Promise<Fields>; rpc: (name: string, args: Fields) => Promise<unknown> };

async function night({ admin, apiKey, model, now, random, dry, fill, only, today, purse, left, desk, rpc }: Night) {
  const firstDay = dayAfter(today, AHEAD[0]);
  const errors: string[] = [];
  const dropped: { kind: string; why: string; what: string }[] = [];
  /** Writes down what was not good enough, and why. */
  const drop = (kind: string, why: string, what: unknown): void => {
    if (dropped.length < 300) dropped.push({ kind, why, what: (typeof what === 'string' ? what : JSON.stringify(what ?? '')).slice(0, 200) });
  };
  const made: Row[] = [];
  const book = bible(admin);
  /** One thing that fails does not stop the others. */
  const guarded = (name: string, job: () => Promise<unknown>) => job().catch(e => void errors.push(`${name}: ${message(e)}`));

  // ---- what there is already ----

  /** Every row of a question, read a thousand at a time (that is the most one answer holds). For the kinds that stay small. */
  const all = async (columns: string, narrow: (q: Db) => Db): Promise<Fields[]> => {
    const out: Fields[] = [];
    for (let from = 0; ; from += 1000) {
      const page = await narrow(admin.from('game_content').select(columns)).order('n').range(from, from + 999);
      if (page.error) throw new Error(`could not read game_content: ${page.error.message}`);
      out.push(...(page.data as Fields[]));
      if (page.data.length < 1000) return out;
    }
  };
  const shelves = await rpc('game_shelves', { p_day: today });
  const there = numbersIn(isFields(shelves) ? shelves.there : null);
  const tonight = numbersIn(isFields(shelves) ? shelves.tonight : null);
  const answers = numbersIn(isFields(shelves) ? shelves.answers : null);
  const filled = fill ? [] : await all('kind, day', q => q.in('kind', [...DAILY]).gte('day', firstDay));

  /** The lines that share these marks, for each set of marks: see game_seen() in the migration. */
  const seen = async (kind: Kind, sets: readonly (readonly string[])[], least: number): Promise<Had[][]> => {
    const none = sets.map((): Had[] => []);
    if (!sets.some(s => s.length >= least)) return none;
    const data = await rpc('game_seen', { p_kind: kind, p_sets: sets, p_least: least });
    return none.map((_, i) => rowsOf(Array.isArray(data) ? data[i] : null).map(r => ({ text: String(r.text ?? ''), ref: String(r.ref ?? ''), answer: String(r.answer ?? '') })));
  };

  // How far the writer has got on its roads, and how much of what it asked for was good lately.
  const walked: Record<string, number> = {};
  const asked: Partial<Record<Kind, number>> = {};
  const lately = await admin.from('game_runs').select('day, purse, walked, asked, kept').order('n', { ascending: false }).limit(40);
  if (lately.error) errors.push(`could not read game_runs: ${lately.error.message}`);
  const runs = rowsOf(lately.data);
  Object.assign(walked, numbersIn(runs.find(r => isFields(r.walked) && Object.keys(r.walked).length)?.walked));
  const yieldOf = (kind: Kind, of: readonly Fields[] = runs): number => {
    const all = (what: string) => sum(of.map(r => numbersIn(r[what])[kind] ?? 0));
    return Math.min(1, Math.max(0.05, (all('kept') + 20 * USUAL[kind]) / (all('asked') + 20)));
  };
  /** Nothing new comes of it any more: the last three times hardly anything was good. */
  const dry3 = (kind: Kind): boolean => {
    const last = runs.filter(r => r.purse === purse && numbersIn(r.asked)[kind]).slice(0, 3);
    return last.length === 3 && sum(last.map(r => numbersIn(r.kept)[kind] ?? 0)) < 0.15 * sum(last.map(r => numbersIn(r.asked)[kind]));
  };

  // What comes with the app, so that nothing new says the same. The night goes on without it.
  let starter: { clues: Fields[]; said: Fields } = { clues: [], said: {} };
  await guarded(STARTER_FILE, async () => {
    const { data } = await admin.storage.from(BUCKET).download(STARTER_FILE);
    // (without one in the bucket: the one that was deployed along with this function, see supabase/SQL_CHANGES.md)
    const file = data ? JSON.parse(await data.text()) : (globalThis as { GAME_CLUES?: unknown }).GAME_CLUES;
    if (isFields(file)) starter = { clues: rowsOf(file.clues), said: isFields(file.said) ? file.said : {} };
  });
  const builtIn = (kind: Kind): string[] => (Array.isArray(starter.said[kind]) ? (starter.said[kind] as unknown[]).filter((s): s is string => typeof s === 'string') : []);

  // ---- how much is wanted ----

  const wanted = (kind: Kind) => !only || only.includes(kind);
  /** The kinds that nothing new can be made of: every place, story or list has had its fill. */
  const finished = new Set<Kind>();
  const finish = (kind: Kind, why: string) => {
    finished.add(kind);
    drop(kind, why, '');
  };
  /** How many more good ones of a kind are wanted now. (A trial run saves nothing, so it always shows a full night's work.) */
  const owed = (kind: Kind): number => {
    if (!wanted(kind)) return 0;
    if (dry) return NIGHTLY[kind];
    const have = there[kind] ?? 0;
    if (fill) return dry3(kind) ? 0 : Math.max(0, (SHELVES[kind] ?? 0) - have);
    return Math.max(0, Math.min(NIGHTLY[kind] - (tonight[kind] ?? 0), (ROOM[kind] ?? Infinity) - have));
  };
  /**
   * How many to ask for so that so many are good: as many more as it took lately, and no more than one call does well. In a whole
   * night never more than three times what is wanted, and fewer when less than a third is good: asking again and again costs, and
   * where the Bible has hardly anything new left to tell, nothing comes of it.
   */
  const room = (kind: Kind): number => {
    if (fill) return AT_ONCE[kind] * 2;
    const tried = dry ? 0 : sum(runs.filter(r => r.purse === purse).map(r => numbersIn(r.asked)[kind] ?? 0));
    return Math.max(0, Math.min(AT_ONCE[kind], Math.ceil(NIGHTLY[kind] * 3 * Math.min(1, yieldOf(kind) / 0.35)) - tried));
  };
  const asks = (kind: Kind): number => Math.min(room(kind), Math.ceil(owed(kind) / yieldOf(kind)));
  const days = (kind: Kind) => (fill || !wanted(kind) ? [] : dry ? [dayAfter(today, AHEAD[AHEAD.length - 1])] : daysToFill(today, filled.filter(r => r.kind === kind).map(r => String(r.day))));
  /** So many were asked for. (Only once the answer is there: a night on which OpenAI is down says nothing about what the Bible has left.) */
  const count = (kind: Kind, many: number) => void (asked[kind] = (asked[kind] ?? 0) + many);
  /** The lines of an answer. One without any is written down as it came. */
  const linesOf = (kind: Kind, content: string): string[][] => {
    const rows = rowsIn(content);
    if (!rows.length) drop(kind, 'nothing in the answer could be used', content);
    return rows;
  };

  // ---- the model ----

  const spent = new Map<string, Spent>();
  /** Half price, as long as OpenAI offers it. After three calls in one night that found no place, the full price is paid. */
  let half = true;
  const patient = fill || runs.filter(r => r.purse === purse).length < 3;
  let effort = true;
  let broke = false;
  /** Questions that are out, and those that wait for the money one of them brings back. */
  let out = 0;
  const waiting: (() => void)[] = [];

  const ask = async (what: string, system: string, user: string, most: number, think = false): Promise<string> => {
    if (!apiKey) throw new Error('OPENAI_API_KEY is not set');
    for (;;) {
      const cheap = half;
      const unthinking = effort;
      // The money is put aside before the question goes out, as if the answer were as long as it may be. What is left over comes back.
      // Whoever writes something also puts aside what its second reading will cost: without that, the writing would be for nothing.
      const aside = usdOf(model, { read: Math.ceil((system.length + user.length) / 3) + 20, written: most }, cheap) * (READINGS.includes(system) ? 1 : 1.8);
      for (;;) {
        if (left() < LEAST_MS) throw new Error('no time left in this call');
        if ((await desk('take', aside)).go === true) break;
        if (!out) {
          broke = true;
          throw new Error(`the money is used up${model in PRICES ? '' : ` (what ${model} costs is not in PRICES, so it is taken to be very dear)`}`);
        }
        await new Promise<void>(done => waiting.push(done));
      }
      out++;
      let res: Response;
      try {
        res = await fetch('https://api.openai.com/v1/chat/completions', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${apiKey}` },
          signal: AbortSignal.timeout(Math.min(ANSWER_MS, left() - 5000)),
          body: JSON.stringify({
            model,
            // it is a model that thinks first unless it is told not to, and thinking is paid for as writing
            ...(unthinking ? { reasoning_effort: think ? 'low' : 'none' } : {}),
            ...(cheap ? { service_tier: 'flex' } : {}),
            max_completion_tokens: most,
            store: false,
            messages: [
              { role: 'system', content: system },
              { role: 'user', content: user },
            ],
          }),
        });
        // (without an answer nobody knows whether it was paid for, so what was put aside is gone)
        if (res.ok) {
          const data = await res.json();
          const used = { read: Number(data.usage?.prompt_tokens) || 0, written: Number(data.usage?.completion_tokens) || 0 };
          const usd = usdOf(model, used, cheap && (data.service_tier ?? 'flex') === 'flex');
          const sofar = spent.get(what) ?? { calls: 0, read: 0, written: 0, usd: 0 };
          spent.set(what, { calls: sofar.calls + 1, read: sofar.read + used.read, written: sofar.written + used.written, usd: sofar.usd + usd });
          if (cheap && (data.service_tier ?? 'flex') !== 'flex') half = false; // (asked for at half price, and billed in full)
          await desk('back', aside - usd);
          const [said] = Array.isArray(data.choices) ? data.choices : [];
          const content = said?.message?.content;
          if (typeof content !== 'string' || !content) throw new Error('OpenAI gave an empty answer');
          // an answer that was too long breaks off in the middle of a line, and half a line may look like a whole one
          return said.finish_reason === 'length' ? content.slice(0, content.lastIndexOf('\n') + 1) : content;
        }
        await desk('back', aside);
      } finally {
        out--;
        for (const wake of waiting.splice(0)) wake();
      }
      const said = (await res.text()).slice(0, 400);
      if (res.status === 400 && unthinking && /reasoning/i.test(said)) effort = false; // another model (GAMES_MODEL) may not know that setting
      else if (cheap && res.status === 429 && /flex|capacity|resource.?unavailable/i.test(said)) {
        if (patient) throw new Error('no place at half price just now');
        half = false;
      } else if (cheap && res.status < 429 && /service.?tier|flex/i.test(said)) half = false; // no half price for this model
      else throw new Error(`OpenAI answered ${res.status}: ${said.slice(0, 200)}`);
    }
  };
  /** The same question for several parts of a list, all at once. One that fails loses only its own part. */
  const askAll = <T>(what: string, parts: readonly T[][], one: (part: T[]) => Promise<unknown>) => Promise.all(parts.map(part => guarded(what, () => one(part))));

  type Group = { about: string; words: string; lines: string[] };
  /** The second reading: lines beside the Bible's words. The letters for every line, in order; "" where it said nothing. */
  const check = async (what: string, groups: readonly Group[], system = CHECK): Promise<string[]> => {
    const out = groups.map(g => g.lines.map(() => ''));
    const think = system === FAIR;
    const parts = packed(groups.map((g, i) => ({ g, i })), ({ g }) => g.about.length + g.words.length + sum(g.lines.map(l => l.length + 4)), LONG);
    await askAll(what, parts, async part => {
      let n = 0;
      const user = part.map(({ g }) => `${g.about}\n${g.words}\n${g.lines.map(l => `${++n}. ${l}`).join('\n')}`).join('\n\n');
      const letters = lettersIn(await ask(what, system, user, 40 + n * 8 + (think ? THOUGHT.start + n * THOUGHT.line : 0), think));
      n = 0;
      for (const { g, i } of part) g.lines.forEach((_, k) => void (out[i][k] = letters.get(++n) ?? ''));
    });
    return out.flat();
  };
  /** One letter for each numbered line of a list. */
  const letters = async (what: string, system: string, lines: readonly string[]): Promise<string[]> => {
    const said = lettersIn(await ask(what, system, lines.map((l, i) => `${i + 1}. ${l}`).join('\n'), 40 + lines.length * 8));
    return lines.map((_, i) => (said.get(i + 1) ?? '').slice(0, 1));
  };
  const reading = (letter: string) => (letter ? `the second reading (${letter.split('').join(', ')})` : 'no second reading');

  /** Adds a puzzle, if nothing at all is wrong with it. */
  const add = (kind: Kind, day: string | null, body: Fields, marks: readonly string[] = [], by = model): boolean => {
    const wrong = wrongWith(kind, body);
    const key = keyOf(kind, body);
    if (wrong || made.some(r => r.kind === kind && r.key === key)) {
      drop(kind, wrong ?? 'a repeat', body);
      return false;
    }
    made.push({ kind, day, key, body, marks: [...marks], live_on: day ?? firstDay, model: by });
    return true;
  };
  /** The level as the model gave it: in between is nothing at all. */
  const graded = (v: unknown): Level => (numberIn(v) === 1 ? { level: 1 } : numberIn(v) === 3 ? { level: 3 } : {});
  const level = ({ level: known }: Level): Level => (known ? { level: known } : {});

  // ---- the word of the day ----

  const everyChapter = Object.entries(CHAPTERS).flatMap(([name, list]) => list.map(number => ({ name, number })));
  const word = async () => {
    const need = days('word');
    if (!need.length) return;
    const used = (await all('key', q => q.eq('kind', 'word'))).map(r => String(r.key));
    const words = used.map(k => k.split(' ')[0]);
    const free = new Set(rested(WORDS, w => w, words, 60));
    const pool: Pair[] = [];
    for (let tries = 0; tries < 4 && pool.length < need.length * 6; tries++) {
      const read = await Promise.all(sample(everyChapter, 10, random).map(c => book.alone(c.name, c.number).catch(() => [] as Verse[])));
      // (the last time round, any word of the list will do)
      for (const verses of read) pool.push(...sample(pairsIn(verses, tries < 3 ? free : new Set(WORDS)).filter(p => !used.includes(keyOf('word', p)) && !pool.some(o => o.word === p.word)), 1, random));
    }
    const pairs = pool.filter((p, i) => pool.findIndex(o => o.word === p.word) === i).slice(0, need.length * 7);
    if (!pairs.length) throw new Error('no verse was found for the word of the day');
    const chosen: (Pair & { hint: string })[] = [];
    await guarded('word', async () => {
      // (two more than are needed: a hint that does not get past its reading is no loss then)
      const said = await ask('word', ASK.word.replace('@', String(need.length + 2)), pairs.map((p, i) => `${i + 1}. ${p.word}: ${near(p.text, p.word, 90)}`).join('\n'), 60 + (need.length + 2) * 70);
      for (const [n, ...hints] of linesOf('word', said)) {
        const pair = pairs[numberIn(n) - 1];
        // (a hint for a line that it does not name could be for another word)
        if (!pair || chosen.some(c => c.word === pair.word)) continue;
        const hint = hints.map(sentence).find(h => !wrongWith('word', { ...pair, hint: h }));
        if (hint) chosen.push({ ...pair, hint });
        else drop('word', 'no hint was good enough', `${pair.word}: ${hints.join(' / ')}`);
      }
      // the second reading: a hint that it does not say yes to goes, and the word gets the plain one that code makes
      const verdict = await check('word', chosen.map(c => ({ about: c.ref, words: c.text, lines: [`${c.hint} (${c.word})`] })));
      const fine = chosen.filter((c, i) => verdict[i][0] === 'y' || (drop('word', reading(verdict[i]), `${c.word}: ${c.hint}`), false));
      chosen.splice(0, chosen.length, ...fine);
    });
    need.forEach((day, i) => {
      // without the model there is a plain hint, which code makes
      const own = chosen[i] ?? pairs.filter(p => !chosen.some(c => c.word === p.word))[i - chosen.length] ?? pairs[i % pairs.length];
      const { word: w, ref, text } = own;
      add('word', day, { word: w, ref, text, hint: chosen[i]?.hint ?? plainHint(w, ref), ...(EASY_WORDS.has(w) ? { level: 1 } : HARD_WORDS.has(w) ? { level: 3 } : {}) }, [], chosen[i] ? model : 'code');
    });
  };

  // ---- the two roads through the Bible ----

  /** The next stops on a road. `used` says how many of them were really used, and that is how far it has come. */
  const next = (road: 'fact' | 'clue', many: number): Stop[] => {
    const at = walked[road] ?? 0;
    return Array.from({ length: Math.min(many, ROADS[road].length) }, (_, i) => ROADS[road][(at + i) % ROADS[road].length]);
  };
  const come = (road: 'fact' | 'clue', used: number) => void (walked[road] = (walked[road] ?? 0) + used);

  const ownFacts = (): (Had & { marks: Set<string>; places: Set<string> })[] =>
    rowsOf(starter.said.fact).map(f => ({ text: String(f.say), ref: String(f.ref), answer: '', marks: marksOf(String(f.say)), places: new Set(placeMarks(String(f.ref))) }));

  const fact = async () => {
    const lines = asks('fact');
    if (lines < 2) return;
    const own = ownFacts();
    /** `open`: the verses that have room for a card. */
    type Halt = { at: Passage; open: Map<number, string>; title: string; ask: number; told: Had[] };
    const halts: Halt[] = [];
    let want = lines;
    for (let look = 0; look < 4 && want > 0; look++) {
      const stops = next('fact', Math.ceil(want / 3) + 2);
      const [texts, had] = await Promise.all([Promise.all(stops.map(s => book.passage(s.ref))), seen('fact', stops.map(s => placeMarks(s.ref)), 1)]);
      let used = 0;
      for (const [i, stop] of stops.entries()) {
        if (want <= 0) break;
        used++;
        const at = texts[i];
        if (!at) {
          drop('fact', 'the passage is not in the table', stop.ref);
          continue;
        }
        const places = placeMarks(stop.ref);
        const told: Had[] = [...own.filter(f => places.some(p => f.places.has(p))), ...had[i]];
        // a verse that has its two cards is not shown to the writer any more: nothing comes back, and the question is shorter
        const free = (v: number) => CARDS_TO_A_VERSE - told.filter(t => t.ref === shown({ ...refOf(at.ref)!, from: v, to: v })).length;
        const open = new Map([...at.verses].filter(([v]) => free(v) > 0));
        // (not from nearly every verse: that makes dull cards)
        const many = Math.min(5, Math.max(2, Math.round(open.size * 0.6)), sum([...open.keys()].map(free)), Math.max(2, want));
        if (many < 2) continue; // this place has had its fill
        halts.push({ at, open, title: stop.title ?? '', ask: many, told });
        want -= many;
      }
      come('fact', used);
      if (!used) break;
    }
    if (!halts.length) return finish('fact', 'every place has had its fill');
    // true and not true near half and half at each level, or the easy cards would teach people to always say no
    const lean: Record<string, { yes: number; no: number }> = {};
    for (const l of ['1', '2', '3']) {
      const n = isFields(shelves) && isFields(shelves.facts) ? numbersIn(shelves.facts[l]) : {};
      lean[l] = { yes: n.yes ?? 0, no: n.no ?? 0 };
    }
    const spare = (l: string) => 6 + 0.2 * (lean[l].yes + lean[l].no);
    // (a tall tale is harder to get past the second reading, so mostly a few more of them are asked for)
    const ahead = sum(Object.values(lean).map(l => l.yes - l.no));
    const share = 0.5 - Math.max(-0.25, Math.min(0.25, ahead / 100));
    let owe = 0;
    const trueOf = (many: number) => {
      const n = Math.round(many * share + owe);
      owe += many * share - n;
      return n;
    };
    const wish = ['1', '3'].flatMap(l => (lean[l].yes - lean[l].no > spare(l) / 2 ? [`tall tales of level ${l}`] : lean[l].no - lean[l].yes > spare(l) / 2 ? [`true ones of level ${l}`] : []));

    type Good = { body: Fields; halt: Halt; marks: Set<string> };
    const good: Good[] = [];
    await askAll('fact', packed(halts, h => h.title.length + h.at.ref.length + sum([...h.open.values()].map(t => t.length + 4)) + sum(h.told.slice(-TOLD).map(t => t.text.length + 1)) + 35, LONG - 100), async part => {
      const user = part.map((h, i) => `${i + 1}. ${h.title ? `${h.title}, ` : ''}${h.at.ref}: ${h.ask} cards, ${trueOf(h.ask)} true\n${[...h.open].map(([v, t]) => `${v} ${t}`).join(' ')}${h.told.length ? `\ntold: ${h.told.slice(-TOLD).map(t => t.text).join(' ')}` : ''}`).join('\n\n');
      const said = linesOf('fact', await ask('fact', ASK.fact, `${user}${wish.length ? `\n\nMost needed: ${wish.join(', ')}.` : ''}`, 60 + sum(part.map(h => h.ask)) * 80));
      count('fact', sum(part.map(h => h.ask)));
      for (const [p, verse, so, say, why, grade] of said) {
        const halt = part[numberIn(p) - 1];
        // ("28-31" is 28)
        const v = numberIn(verse);
        const yes = /^(t|y)/i.test(so ?? '') ? true : /^(f|n)/i.test(so ?? '') ? false : undefined;
        const body: Fields = { say: sentence(say), yes, why: sentence(why), ref: halt?.open.has(v) ? shown({ ...refOf(halt.at.ref)!, from: v, to: v }) : '', ...graded(grade) };
        const wrong = !body.ref ? 'no such verse' : wrongWith('fact', body);
        const marks = marksOf(String(body.say));
        if (wrong) drop('fact', wrong, body);
        else if ([...halt.told.map(t => t.ref), ...good.map(g => g.body.ref)].filter(r => r === body.ref).length >= CARDS_TO_A_VERSE) drop('fact', 'this verse has its two cards', body);
        else if ([...halt.told, ...own].some(t => sameThing(marks, marksOf(t.text), nearness(String(body.ref), t.ref))) || good.some(g => sameThing(marks, g.marks, nearness(String(body.ref), String(g.body.ref))))) drop('fact', 'a repeat', body);
        else good.push({ body, halt, marks });
      }
    });
    // the same thing told of another place: only the lines that share two telling words are looked at
    const far = good.length ? await seen('fact', good.map(g => telling(g.marks)), 2) : [];
    const fresh = good.filter((g, i) => {
      const again = far[i].find(h => sameThing(g.marks, marksOf(h.text), nearness(String(g.body.ref), h.ref)));
      if (again) drop('fact', `a repeat of \u201c${again.text}\u201d`, g.body);
      return !again;
    });
    // each passage once, with its lines under it. Nothing says which lines are meant to be true.
    const order = halts.flatMap(h => fresh.filter(g => g.halt === h));
    const beside = (cards: readonly Good[], line: (g: Good) => string): Group[] => halts.filter(h => cards.some(g => g.halt === h)).map(h => ({ about: h.at.ref, words: h.at.text, lines: cards.filter(g => g.halt === h).map(line) }));
    const verdict = await check('fact', beside(order, g => `${g.body.say} | ${g.body.why}`));
    // and the tall tales that are left once more, on their own
    const tales = order.filter((g, i) => !g.body.yes && verdict[i] === 'ny');
    const fair = tales.length ? await check('fair', beside(tales, g => String(g.body.say)), FAIR) : [];
    order.forEach(({ body, marks }, i) => {
      const l = lean[String(body.level ?? 2)];
      const more = body.yes ? l.yes - l.no : l.no - l.yes;
      const last = tales.findIndex(g => g.body === body);
      if (verdict[i] !== (body.yes ? 'yy' : 'ny')) drop('fact', reading(verdict[i]), body);
      else if (!body.yes && fair[last]?.[0] !== 'n') drop('fact', fair[last] ? `not plainly untrue (${fair[last][0]})` : 'nobody said that it is a fair tall tale', body);
      else if (more >= spare(String(body.level ?? 2))) drop('fact', `enough ${body.yes ? 'true ones' : 'tall tales'} of level ${body.level ?? 2} for now`, body);
      else if (add('fact', null, body, [...placeMarks(String(body.ref)), ...marks])) l[body.yes ? 'yes' : 'no']++;
    });
  };

  const clue = async () => {
    const lines = asks('clue');
    if (!lines) return;
    const own = new Map<string, string[]>();
    for (const c of starter.clues) own.set(String(c.answer).toLowerCase(), [...(own.get(String(c.answer).toLowerCase()) ?? []), String(c.clue)]);
    const taken = new Map<string, number>();
    const times = (w: string) => (answers[w] ?? 0) + (own.get(w)?.length ?? 0) + (taken.get(w) ?? 0);
    type Line = Verse & { words: string[]; had: string[] };
    const picked: Line[] = [];
    for (let look = 0; look < 4 && picked.length < lines; look++) {
      const stops = next('clue', Math.ceil((lines - picked.length) / 3) + 2);
      const [texts, had] = await Promise.all([Promise.all(stops.map(s => book.passage(s.ref))), seen('clue', stops.map(s => placeMarks(s.ref).filter(m => !m.startsWith('#'))), 1)]);
      let used = 0;
      for (const [i, stop] of stops.entries()) {
        if (picked.length >= lines) break;
        used++;
        const at = texts[i];
        if (!at) {
          drop('clue', 'the passage is not in the table', stop.ref);
          continue;
        }
        const where = refOf(stop.ref)!;
        const choice: (Line & { least: number })[] = [];
        for (const [v, text] of at.verses) {
          if (text.length < 40 || text.length > 170 || obscure(text)) continue;
          const ref = shown({ ...where, from: v, to: v });
          const gone = new Set(had[i].filter(h => h.ref === ref).map(h => h.answer.toLowerCase()));
          const words = sample(answersIn(text).filter(w => !gone.has(w) && times(w) < MOST_OF_AN_ANSWER), 99, random).sort((a, b) => times(a) - times(b));
          // new answers first. Words that have clues are only offered when there is hardly anything else, and then with their clues.
          const fresh = words.filter(w => !times(w));
          const offer = fresh.length > 1 ? fresh.slice(0, 5) : words.slice(0, 3);
          if (offer.length) choice.push({ ref, text, words: offer, had: [], least: times(offer[0]) });
        }
        for (const { least: _least, ...line } of sample(choice, 99, random).sort((a, b) => a.least - b.least).slice(0, 4)) {
          if (picked.length >= lines) break;
          picked.push(line);
          for (const w of line.words) taken.set(w, (taken.get(w) ?? 0) + 1);
        }
      }
      come('clue', used);
      if (!used) break;
    }
    if (!picked.length) return finish('clue', 'no verse with an answer left in it');
    // what is said of these answers already
    const known = new Map<string, string[]>();
    const old = [...new Set(picked.flatMap(l => l.words))].filter(w => answers[w] || own.has(w));
    const rows = await seen('clue', old.map(w => [`=${w}`]), 1);
    old.forEach((w, i) => known.set(w, [...(own.get(w) ?? []), ...rows[i].map(r => r.text)]));
    for (const l of picked) l.had = l.words.flatMap(w => (known.get(w) ?? []).slice(-2));

    type Good = { body: Fields; text: string; word: string };
    const good: Good[] = [];
    await askAll('clue', packed(picked, l => l.text.length + sum(l.words.map(w => w.length + 2)) + sum(l.had.map(h => h.length + 2)) + 6, LONG), async part => {
      const said = linesOf('clue', await ask('clue', ASK.clue, part.map((l, i) => `${i + 1}. ${l.words.join(', ')}${l.had.length ? ` [${l.had.join('; ')}]` : ''}: ${l.text}`).join('\n'), 60 + part.length * 40));
      count('clue', part.length);
      for (const [n, answer, text, grade] of said) {
        const from = part[numberIn(n) - 1];
        const w = String(answer ?? '').trim().toLowerCase();
        const body: Fields = { answer: w.toUpperCase(), clue: titled(text), ref: from?.ref ?? '', ...graded(grade) };
        const marks = marksOf(String(body.clue));
        const again = [...(known.get(w) ?? []), ...good.filter(g => g.word === w).map(g => String(g.body.clue))].some(c => sameThing(marks, marksOf(c), 'verse'));
        const wrong = !from ? 'no such verse' : !from.words.includes(w) ? 'not one of the words' : (wrongWith('clue', body) ?? (again ? 'a repeat' : good.some(g => g.body.ref === from.ref) ? 'two for one line' : null));
        if (wrong) drop('clue', wrong, body);
        else good.push({ body, text: from.text, word: w });
      }
    });
    const verdict = await check('clue', good.map(g => ({ about: String(g.body.ref), words: g.text, lines: [`${g.body.clue}: ${g.body.answer}`] })));
    good.forEach(({ body, word: w }, i) => {
      if (verdict[i][0] !== 'y') drop('clue', reading(verdict[i]), body);
      else add('clue', null, body, [String(body.ref), `=${w}`]);
    });
  };

  // ---- people ----

  const who = async () => {
    const most = room('who');
    const need = days('who').slice(0, most);
    const more = owed('who') - need.length;
    const extra = more > 0 ? Math.min(most - need.length, Math.ceil(more / yieldOf('who'))) : 0;
    if (!need.length && !extra) return;
    const had = (await all('key, day, body', q => q.eq('kind', 'who'))).map(r => ({ name: String(r.key).split(':')[0], ref: String((r.body as Fields).ref), day: String(r.day ?? '') }));
    const names = had.map(h => h.name);
    const guests: { person: Person; ref: string; day: string | null }[] = [];
    for (const day of need) {
      // the one who has had the longest rest, and a woman at least every third day
      const before = [...had, ...guests.map(g => ({ name: g.person.name, day: g.day ?? '' }))].filter(h => h.day && h.day < day).sort((a, b) => (a.day < b.day ? -1 : 1));
      const two = before.slice(-2).map(h => PEOPLE.find(p => p.name === h.name));
      const her = two.length === 2 && two.every(p => p && !p.woman);
      const free = rested(PEOPLE, p => p.name, names, 40).filter(p => !guests.some(g => g.person === p));
      const person = sample(her && free.some(p => p.woman) ? free.filter(p => p.woman) : free, 1, random)[0];
      const fresh = person.refs.filter(r => !had.some(h => h.name === person.name && h.ref === r));
      guests.push({ person, ref: sample(fresh.length ? fresh : person.refs, 1, random)[0], day });
    }
    // and for the shelf: a passage that nobody has been told from yet
    const untold = PEOPLE.flatMap(person => person.refs.map(ref => ({ person, ref, day: null }))).filter(u => !had.some(h => h.name === u.person.name && h.ref === u.ref) && !guests.some(g => g.person === u.person && g.ref === u.ref));
    guests.push(...sample(untold, extra, random));
    if (extra && !untold.length) finished.add('who');
    if (!guests.length) return;
    const ready: ((typeof guests)[number] & { at: Passage; about: string })[] = [];
    for (const g of guests) {
      const at = await book.passage(g.ref);
      if (at) ready.push({ ...g, at, about: `${g.person.name}${g.person.also.length ? ` (also ${g.person.also.join(', ')})` : ''}, ${g.person.was}` });
      else drop('who', 'the passage is not in the table', `${g.person.name}, ${g.ref}`);
    }
    const fine: { g: (typeof ready)[number]; lines: string[] }[] = [];
    await askAll('who', packed(ready, g => g.at.text.length + g.about.length, LONG), async part => {
      const said = linesOf('who', await ask('who', ASK.who, part.map((g, i) => `${i + 1}. ${g.about}.\n${g.at.text}`).join('\n\n'), 60 + part.length * 220));
      count('who', part.length);
      part.forEach((g, i) => {
        const names = namesOf(g.person);
        const lines = said.filter(([n]) => numberIn(n) === i + 1).map(([, c]) => sentence(c)).filter((c, k, list) => list.indexOf(c) === k).slice(0, 8).filter(c => {
          const wrong = badSentence(c, 90) ?? (saysName(c, names) ? 'says the name' : /\b(I|me|my|mine|we|us|our)\b/i.test(c) ? null : 'nobody is speaking');
          if (wrong) drop('who', wrong, `${g.person.name}: ${c}`);
          return !wrong;
        });
        if (lines.length < 5) drop('who', 'too few good clues', g.person.name);
        else fine.push({ g, lines });
      });
    });
    const verdict = await check('who', fine.map(({ g, lines }) => ({ about: `${g.about}, is speaking.`, words: g.at.text, lines })));
    let at = 0;
    for (const { g, lines } of fine) {
      const clear = lines.filter(c => {
        const letter = verdict[at++];
        if (letter[0] !== 'y') drop('who', reading(letter), `${g.person.name}: ${c}`);
        return letter[0] === 'y';
      });
      if (clear.length < 5) {
        drop('who', 'too few true clues', g.person.name);
        continue;
      }
      // the last one is the one that tells, so it is never the one that is left over
      const five = [...clear.slice(0, 4), clear[clear.length - 1]];
      add('who', g.day, { name: g.person.name, clues: five, wrong: wrongNames(g.person, g.at.text, random), about: aboutThem(g.person), ref: g.at.ref, ...level(g.person) });
    }
  };

  // ---- stories ----

  /** The next stories that nobody has been told yet, in the app or in the table. Each has three chances. */
  const stories = async (kind: 'emoji' | 'road', many: number): Promise<(Story & { at: Passage })[]> => {
    const list = TELLING[kind];
    const had = [...builtIn(kind), ...(await all('body', q => q.eq('kind', kind))).flatMap(r => [String((r.body as Fields).title), String((r.body as Fields).ref)])];
    const places = had.map(refOf).filter((r): r is Ref => !!r);
    const told = (s: Story) => had.includes(s.title) || places.some(p => touches(p, refOf(s.ref)!));
    const out: (Story & { at: Passage })[] = [];
    let n = walked[kind] ?? 0;
    for (; n < list.length * 3 && out.length < many; n++) {
      const s = list[n % list.length];
      const at = told(s) || out.some(o => o.title === s.title) ? null : await book.passage(s.ref);
      if (at) out.push({ ...s, at });
    }
    walked[kind] = n;
    return out;
  };

  const emoji = async () => {
    const many = asks('emoji');
    if (!many) return;
    const list = await stories('emoji', many);
    if (!list.length) return finish('emoji', 'every story has been told');
    type Good = { body: Fields; at: Passage; titles: string[] };
    const good: Good[] = [];
    await askAll('emoji', packed(list, s => s.at.text.length + s.title.length, LONG), async part => {
      const said = linesOf('emoji', await ask('emoji', ASK.emoji, part.map((s, i) => `${i + 1}. ${s.title}: ${s.at.text}`).join('\n\n'), 60 + part.length * 90));
      count('emoji', part.length);
      for (const [n, pics, line] of said) {
        const from = part[numberIn(n) - 1];
        if (!from) {
          drop('emoji', 'no such passage', pics);
          continue;
        }
        const wrong = wrongTitles(from.title, from.ref, from.tags, random);
        const body: Fields = { emoji: (picturesIn(older(pics ?? '')) ?? []).join(''), title: from.title, wrong, line: sentence(line), ref: from.ref, ...level(from) };
        const bad = wrongWith('emoji', body) ?? (good.some(g => g.body.ref === from.ref) ? 'a repeat' : null);
        if (bad) drop('emoji', bad, { ...body, pictures: pics });
        else good.push({ body, at: from.at, titles: sample([from.title, ...wrong], 4, random) });
      }
    });
    if (!good.length) return;
    // somebody who sees only the pictures has to find the right one of the four titles
    const [guesses, verdict] = await Promise.all([
      letters('emoji', GUESS, good.map(g => `${g.body.emoji} a) ${g.titles[0]} b) ${g.titles[1]} c) ${g.titles[2]} d) ${g.titles[3]}`)),
      check('emoji', good.map(g => ({ about: g.at.ref, words: g.at.text, lines: [String(g.body.line)] }))),
    ]);
    good.forEach(({ body, titles }, i) => {
      const guess = titles['abcd'.indexOf(guesses[i] || '?')];
      if (guess !== body.title) drop('emoji', `the pictures were taken for \u201c${guess ?? 'nothing'}\u201d`, body);
      // (a joke about the story need not be in the Bible, but it may not go against it)
      else if (!/^[yu]/.test(verdict[i])) drop('emoji', reading(verdict[i]), body);
      else add('emoji', null, body);
    });
  };

  const road = async () => {
    const many = asks('road');
    if (!many) return;
    const list = await stories('road', many);
    if (!list.length) return finish('road', 'every story has been told');
    await askAll('road', list.map(s => [s]), async ([story]) => {
      const said = linesOf('road', await ask('road', ASK.road, `${story.title}\n${story.at.text}`, 900));
      count('road', 1);
      const row = (name: string) => said.find(r => r[0].toUpperCase().startsWith(name)) ?? [];
      const steps = ['1', '2', '3'].map(n => {
        const [, q, real, then, silly, so] = row(n);
        return { ask: question(q), options: [{ say: titled(real), then: sentence(then) }, { say: titled(silly), then: sentence(so) }] };
      });
      const body = { title: story.title, ref: story.ref, start: sentence(row('S')[1]), steps, truth: sentence(row('T')[1]), ...level(story) };
      const wrong = wrongWith('road', body);
      if (wrong) return drop('road', wrong, body);
      const real = steps.map(s => `${s.ask} ${s.options[0].say}. ${s.options[0].then}`);
      const silly = steps.map(s => `${s.ask} ${s.options[1].say}. ${s.options[1].then}`);
      const verdict = (await check('road', [{ about: `${story.ref}. A story told as a game: some of the lines are silly wrong turns.`, words: story.at.text, lines: [body.truth, body.start, ...real, ...silly] }])).map(v => v[0] ?? '');
      // what really happened has to be what the Bible says. The rest may be made up, but may not go against it or be unkind.
      const bad = verdict.findIndex((v, i) => !v || (i === 0 ? v !== 'y' : i < 2 + real.length ? v === 'n' || v === 'x' : v === 'x'));
      if (bad >= 0) return drop('road', reading(verdict[bad]), [body.truth, body.start, ...real, ...silly][bad]);
      // the signs are mixed, and the story says which of them is how it went: without that it could not be played on Hard
      const mixed = steps.map(s => ({ ask: s.ask, options: sample(s.options, 2, random) }));
      add('road', null, { ...body, steps: mixed, way: mixed.map((s, i) => s.options.indexOf(steps[i].options[0])) });
    });
  };

  // ---- words for the baskets and the Potluck ----

  const baskets = async () => {
    const many = asks('baskets');
    if (!many) return;
    const had = (await all('body', q => q.eq('kind', 'baskets'))).flatMap(r => rowsOf((r.body as Fields).baskets)).map(b => String(b.name));
    const boards: { three: Box[]; what: string }[] = [];
    while (boards.length < many) {
      const three = threeBaskets([...had, ...boards.flatMap(b => b.three.map(x => x.name))], random);
      if (!three) break;
      const sorts = three.flatMap(x => x.sorts);
      const [about] = sample(EVERYDAY.filter(e => !e.sorts.some(x => sorts.includes(x)) && !boards.some(b => b.what === e.what)), 1, random);
      if (!about) break;
      boards.push({ three, what: about.what });
    }
    if (!boards.length) return finish('baskets', 'every list has had its fill');
    const mine = new Set(LISTS.map(l => l.name));
    const everyday = had.filter(n => !mine.has(n));
    type Good = { board: (typeof boards)[number]; body: Fields; names: string[]; words: string[] };
    const good: Good[] = [];
    await askAll('baskets', packed(boards, () => 360, LONG), async part => {
      const user = part.map((b, i) => `${i + 1}. Think of ${b.what}. The other three: ${b.three.map(x => `${x.name} (${x.words.join(', ')})`).join('; ')}.`).join('\n');
      const said = linesOf('baskets', await ask('baskets', ASK.baskets, user, 60 + part.length * 50));
      count('baskets', part.length);
      for (const [n, name, ...words] of said) {
        const board = part[numberIn(n) - 1];
        const one = { name: titled(name), words: words.map(titled) };
        const hard = sum((board?.three ?? []).map(x => x.hard));
        const body: Fields = { baskets: [one, ...(board?.three ?? []).map(({ name: own, words: four }) => ({ name: own, words: four }))], ...(hard <= 4 ? { level: 1 } : hard >= 7 ? { level: 3 } : {}) };
        const wrong =
          (board ? null : 'no such puzzle') ?? (good.some(g => g.board === board) ? 'a repeat' : null) ?? wrongWith('baskets', body) ?? unfit([one.name, ...one.words].join('. ')) ??
          (everyday.some(e => sameThing(marksOf(e), marksOf(one.name))) ? 'a repeat' : null);
        if (wrong) drop('baskets', wrong, one);
        else {
          everyday.push(one.name);
          const four = body.baskets as { name: string; words: string[] }[];
          good.push({ board, body, names: sample(four.map(x => x.name), 4, random), words: sample(four.flatMap(x => x.words), 16, random) });
        }
      }
    });
    // somebody who does not know the answer has to sort all sixteen words as they were meant
    await askAll('baskets', packed(good, () => 420, LONG), async part => {
      const said = await ask('baskets', SORT, part.map((g, i) => `${i + 1}. A ${g.names[0]}; B ${g.names[1]}; C ${g.names[2]}; D ${g.names[3]}. Words: ${g.words.map((w, k) => `${k + 1} ${w}`).join(', ')}`).join('\n'), 60 + part.length * 60);
      part.forEach(({ body, names, words }, i) => {
        const line = said.split('\n').find(l => new RegExp(`^\\W*${i + 1}\\s*[:.|]`).test(l)) ?? (part.length === 1 ? said : '');
        const put = new Map([...line.slice(line.search(/[:.|]/) + 1).matchAll(/(\d+)\W*([A-D])\b/gi)].map(m => [words[Number(m[1]) - 1], names['ABCD'.indexOf(m[2].toUpperCase())]]));
        const astray = (body.baskets as { name: string; words: string[] }[]).flatMap(b => b.words.filter(w => put.get(w) !== b.name));
        if (astray.length) drop('baskets', 'some words could go elsewhere', astray.join(', '));
        else add('baskets', null, body);
      });
    });
  };

  const potluck = async () => {
    const many = { potline: asks('potline'), potcard: asks('potcard') };
    if (!many.potline && !many.potcard) return;
    const calls = Math.min(fill ? 4 : 2, Math.max(1, Math.ceil(many.potline / 7), Math.ceil(many.potcard / 20)));
    const topics = sample(TOPICS, calls * 5, random);
    type Good = { kind: 'potline' | 'potcard'; body: Fields; text: string; marks: Set<string> };
    const good: Good[] = [];
    const own = { potline: builtIn('potline').map(marksOf), potcard: builtIn('potcard').map(marksOf) };
    await askAll('potluck', Array.from({ length: calls }, (_, i) => topics.slice(i * 5, i * 5 + 5)), async ideas => {
      const said = linesOf(many.potcard ? 'potcard' : 'potline', await ask('potluck', ASK.potluck, `Ideas for tonight: ${ideas.join('; ')}.`, 800));
      for (const kind of ['potline', 'potcard'] as const) if (many[kind]) count(kind, kind === 'potline' ? 7 : 20);
      for (const [sort, raw] of said) {
        const kind = /^l/i.test(sort) ? 'potline' : /^c/i.test(sort) ? 'potcard' : null;
        if (!kind || !many[kind]) continue;
        const text = kind === 'potline' ? sentence(raw).replace(/_{2,}/g, '____') : smallStart(phrase(raw));
        const body = kind === 'potline' ? { line: text } : { card: text };
        const marks = marksOf(text);
        const wrong = wrongWith(kind, body) ?? ([...own[kind], ...good.filter(g => g.kind === kind).map(g => g.marks)].some(m => sameThing(m, marks)) ? 'a repeat' : null);
        if (wrong) drop(kind, wrong, text);
        else good.push({ kind, body, text, marks });
      }
    });
    for (const kind of ['potline', 'potcard'] as const) {
      const mine = good.filter(g => g.kind === kind);
      // (a card of two words has only one or two that tell it from others)
      const had = mine.length ? await seen(kind, mine.map(g => telling(g.marks)), 1) : [];
      const fresh = mine.filter((g, i) => {
        const again = had[i].find(h => sameThing(g.marks, marksOf(h.text)));
        if (again) drop(kind, `a repeat of \u201c${again.text}\u201d`, g.text);
        return !again;
      });
      await askAll('potluck', packed(fresh, g => g.text.length + 4, LONG), async part => {
        const verdict = await letters('potluck', MANNERS, part.map(g => g.text));
        part.forEach(({ body, text, marks }, i) => {
          if (verdict[i] !== 'y') drop(kind, reading(verdict[i]), text);
          else add(kind, null, body, [...marks]);
        });
      });
    }
  };

  /** No AI here: today's crossword is made by the same code as the phone's, from clues that have had their two days. */
  const cross = async () => {
    const need = days('cross');
    if (!need.length) return;
    const had = (await all('day, key', q => q.eq('kind', 'cross').gte('day', dayAfter(today, -20)))).sort((a, b) => (String(a.day) < String(b.day) ? -1 : 1)).map(r => String(r.key));
    // six hundred clues from anywhere in the collection: more than the builder looks at, and never all of it
    const due = (await rpc('game_clues', { p_from: random(), p_most: 600 })) as unknown;
    // One clue that the phone does not take would lose the whole crossword, so those of the app itself are looked at too.
    // (They may have a blank in them: "Be still, and ____ that I am God".)
    const fine = (c: Fields) => typeof c.answer === 'string' && typeof c.clue === 'string' && /^[A-Z]{3,9}$/.test(c.answer) && !badLine(c.clue.replace('____', 'this').replace(/!/g, '.'), 72, 3) && !givesAway(c.answer, c.clue);
    const list = [...rowsOf(due), ...starter.clues].filter(fine) as { answer: string; clue: string; ref?: string }[];
    for (const day of need) {
      const avoid = [...new Set(had.slice(-12).flatMap(k => k.split(' ')))];
      const puzzle = makeCross(sample(list, list.length, random), Math.floor(Date.parse(day) / DAY_MS), { avoid });
      if (!puzzle) {
        errors.push(`cross: no crossword could be made from ${list.length} clues`);
        return;
      }
      if (add('cross', day, puzzle as unknown as Fields, [], 'code')) had.push(keyOf('cross', puzzle as unknown as Fields));
    }
  };

  await Promise.all([guarded('word', word), guarded('clue', clue), guarded('who', who), guarded('fact', fact), guarded('emoji', emoji), guarded('baskets', baskets), guarded('potluck', potluck), guarded('road', road), guarded('cross', cross)]);

  // ---- saving: all of a kind at once, and one by one where that fails, so that a row the table does not take never loses the rest ----

  const added: Partial<Record<Kind, number>> = {};
  for (const kind of KINDS) {
    const rows = dry ? [] : made.filter(r => r.kind === kind);
    for (const daily of [true, false]) {
      const part = rows.filter(r => !!r.day === daily);
      const save = (some: Row[]) => admin.from('game_content').upsert(some, { onConflict: daily ? 'kind,day' : 'kind,key', ignoreDuplicates: true }).select('n');
      if (!part.length) continue;
      const at_once = await save(part);
      const tries = at_once.error ? await Promise.all(part.map(r => save([r]))) : [at_once];
      for (const t of tries) {
        if (t.error) errors.push(`could not save a ${kind}: ${t.error.message}`.slice(0, 300));
        else if (t.data?.length) added[kind] = (added[kind] ?? 0) + t.data.length;
      }
    }
  }

  const total = [...spent.values()].reduce((a, b) => ({ calls: a.calls + b.calls, read: a.read + b.read, written: a.written + b.written, usd: a.usd + b.usd }), { calls: 0, read: 0, written: 0, usd: 0 });
  const known = model in PRICES;
  const money = (usd: number) => (known ? Math.round(usd * 1e9) / 1e9 : null);
  const by = Object.fromEntries([...spent].map(([what, s]) => [what, { calls: s.calls, read: s.read, written: s.written, cost_usd: money(s.usd) }]));
  const kept = Object.fromEntries(KINDS.filter(k => asked[k]).map(k => [k, made.filter(r => r.kind === k && r.model !== 'code').length]));
  const report = { model, half_price: half, calls: total.calls, tokens_read: total.read, tokens_written: total.written, cost_usd: money(total.usd), cents: known ? Math.round(total.usd * 1e7) / 1e5 : null, by, asked, kept };
  const more = KINDS.filter(k => owed(k) > (dry ? NIGHTLY[k] : (added[k] ?? 0)));
  if (!dry && (total.calls || made.length || errors.length)) {
    const logged = await admin.from('game_runs').insert({
      day: today, purse, added, dropped, errors, walked, asked, kept, calls: total.calls, tokens_read: total.read, tokens_written: total.written, cost_usd: money(total.usd), spent: by, half_price: half, model,
    });
    if (logged.error) errors.push(`could not write the log: ${logged.error.message}`);
  }
  return {
    ok: errors.length === 0, day: today, ...(dry ? { dry: true, would_add: made.map(({ kind, day, live_on, body }) => ({ kind, day, live_on, body })) } : { added }), more, ...report, dropped, errors,
    done: fill && more.every(k => finished.has(k) || dry3(k)), broke,
  };
}

const json = (data: unknown, status = 200) => new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json' } });

/** One call from the scheduler. `env` reads the function's secrets. */
export async function handle(req: Request, env: (name: string) => string | undefined, random: Random = Math.random, now = new Date(), clock: () => number = Date.now): Promise<Response> {
  if (req.method !== 'POST') return json({ error: 'method not allowed' }, 405);
  const url = env('SUPABASE_URL');
  const serviceKey = env('SUPABASE_SERVICE_ROLE_KEY');
  if (!url || !serviceKey) return json({ error: 'server not configured' }, 500);
  const admin = createClient(url, serviceKey, { auth: { persistSession: false } });

  // Only the database scheduler may ask: the caller must hold the service key, or the one the scheduler keeps.
  // (The same rule as supabase/functions/_shared/schedulerOnly.ts.)
  const authorization = req.headers.get('Authorization');
  const token = authorization?.startsWith('Bearer ') ? authorization.slice(7) : '';
  let allowed = !!token && token === serviceKey;
  if (token && !allowed) {
    const configured = await admin.from('notifications_config').select('service_role_key').eq('id', 1).maybeSingle();
    allowed = !configured.error && !!configured.data?.service_role_key && token === configured.data.service_role_key;
  }
  if (!allowed) return json({ error: 'unauthorized' }, 401);

  let body: Fields = {};
  try {
    const sent = await req.json();
    if (isFields(sent)) body = sent;
  } catch {
    // no body is fine
  }
  const only = Array.isArray(body.only) ? KINDS.filter(k => (body.only as unknown[]).includes(k)) : null;
  const work = run({ admin, apiKey: env('OPENAI_API_KEY') ?? '', model: env('GAMES_MODEL') || MODEL, now, random, dry: body.dry === true, fill: body.fill === true, only, clock });
  // The scheduler is answered at once, and the work goes on behind the answer. The database sends its calls in turns and waits
  // for the slowest of each turn: while this one was open, nobody would get their prayer reminder. What came of it is in
  // game_runs. (A trial run keeps nothing, so whoever asks for one waits for it.)
  const edge = (globalThis as { EdgeRuntime?: { waitUntil(job: Promise<unknown>): void } }).EdgeRuntime;
  if (edge && body.dry !== true) {
    edge.waitUntil(work.catch(e => console.error('generate-games', message(e))));
    return json({ ok: true, started: true }, 202);
  }
  try {
    return json(await work);
  } catch (e) {
    return json({ ok: false, error: message(e) }, 500);
  }
}

// ---------------------------------------------------------------------------------------------------------------------
// The crossword builder. Everything between the two marks is a copy of src/games/cross/grid.ts, word for word, so that
// the server and the phone make the same kind of puzzle and mean the same by a good one. Do not change it here: change it
// there, and then run scripts/build-game-data.js, which copies it again. (A test holds the two together.)

// <grid>
type GridClue = { answer: string; clue: string; ref?: string };
type GridWord = { n: number; r: number; c: number; answer: string; clue: string; ref?: string };
type GridPuzzle = { rows: string[]; across: GridWord[]; down: GridWord[] };
/** A word on the board: which one of the list, where its first letter is, and which way it runs. */
type GridSpot = { w: number; r: number; c: number; down: boolean };
/** Words laid on the board: how many others each of them crosses, and how good it is (below 0: too few words). */
type GridLayout = { spots: GridSpot[]; crossings: number[]; score: number; cell: number[]; top: number; left: number; bottom: number; right: number };

const GRID = {
  /** Rows, and columns, at most. */
  side: 9,
  /** Answers in a puzzle. */
  fewest: 7,
  most: 11,
  /** Letters in an answer, and at most in a clue and in the place of a verse. */
  short: 3,
  long: 9,
  clue: 70,
  ref: 40,
  /** How many words are looked at for one puzzle, so that a long list takes no longer than a short one. */
  words: 240,
  /** How many make a good puzzle, and for how many days an answer has a rest when there are enough others. */
  enough: 100,
  rest: 4,
  /** Layouts begun, and how often the best of them has a few words lifted out and others tried in their place. */
  tries: 24,
  mends: 130,
  /** The board it is laid on: room for the biggest puzzle on every side of the first word, and an empty edge. */
  board: 19,
} as const;

/** Whole numbers in a mixed-up order, the same ones every time for the same seed. */
function gridNumbers(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return (t ^ (t >>> 14)) >>> 0;
  };
}

/** A clue as bare words, to compare it with another. */
function gridBare(clue: string): string {
  return clue.toUpperCase().replace(/[^A-Z]+/g, ' ').trim();
}

/** The words that stand in some rows, in reading order and with their numbers, as a printed crossword numbers them. */
function gridWords(rows: readonly string[]): { across: GridWord[]; down: GridWord[] } {
  const across: GridWord[] = [];
  const down: GridWord[] = [];
  const has = (r: number, c: number) => r >= 0 && r < rows.length && c >= 0 && c < rows[r].length && rows[r][c] !== '.';
  let n = 0;
  for (let r = 0; r < rows.length; r++) {
    for (let c = 0; c < rows[r].length; c++) {
      if (!has(r, c)) continue;
      const startsAcross = !has(r, c - 1) && has(r, c + 1);
      const startsDown = !has(r - 1, c) && has(r + 1, c);
      if (startsAcross || startsDown) n++;
      if (startsAcross) {
        let answer = '';
        for (let k = c; has(r, k); k++) answer += rows[r][k];
        across.push({ n, r, c, answer, clue: '' });
      }
      if (startsDown) {
        let answer = '';
        for (let k = r; has(k, c); k++) answer += rows[k][c];
        down.push({ n, r, c, answer, clue: '' });
      }
    }
  }
  return { across, down };
}

/** Whether the filled squares of a board all hang together. It has `wide` squares to a row, and the last one is empty. */
function gridInOnePiece(filled: readonly unknown[], wide: number): boolean {
  const left = new Set<number>();
  filled.forEach((is, i) => {
    if (is) left.add(i);
  });
  const next: number[] = [];
  const reach = (i: number) => {
    if (left.delete(i)) next.push(i);
  };
  for (let i = 0; i < filled.length && !next.length; i++) reach(i);
  while (next.length) {
    const i = next.pop()!;
    reach(i - 1);
    reach(i + 1);
    reach(i - wide);
    reach(i + wide);
  }
  return left.size === 0;
}

/**
 * The clues one puzzle may be made of, in an order of its own. Left out: answers and clues of the wrong length, an
 * answer that is already there, and a clue that two answers share. Then those that have a rest: the ones in `avoid`
 * (as long as enough are left), or, with no such list, all that are not for this seed. The list is shared out over four
 * seeds in a row, so that with a seed for each day no answer comes back within four days. (Over fewer when it is short:
 * there are at least a hundred for each.)
 */
function gridPick(clues: readonly GridClue[], seed: number, avoid: readonly string[] | undefined, next: () => number): GridClue[] {
  const answers = new Set<string>();
  let list = clues.filter(({ answer, clue }) => {
    if (typeof answer !== 'string' || typeof clue !== 'string' || answers.has(answer)) return false;
    if (answer.length < GRID.short || answer.length > GRID.long || !/^[A-Z]+$/.test(answer)) return false;
    if (!clue.trim() || clue.length > GRID.clue) return false;
    answers.add(answer);
    return true;
  });
  if (avoid) {
    const spare = Math.max(0, list.length - GRID.enough);
    const resting = new Set(avoid.slice(Math.max(0, avoid.length - spare)));
    list = list.filter(c => !resting.has(c.answer));
  } else {
    const days = Math.max(1, Math.min(GRID.rest, Math.floor(list.length / GRID.enough)));
    const turn = (seed >>> 0) % days;
    list = list.filter((_, i) => i % days === turn);
  }
  const out: GridClue[] = [];
  const said = new Set<string>();
  for (let i = 0; i < list.length && out.length < GRID.words; i++) {
    const j = i + (next() % (list.length - i));
    const one = list[j];
    list[j] = list[i];
    const words = gridBare(one.clue);
    if (said.has(words)) continue;
    said.add(words);
    out.push(one);
  }
  return out;
}

/**
 * A little crossword from a list of answers and clues: 7 to 11 answers on at most 9 rows and 9 columns, all joined
 * up, with as many crossings as can be found in a moment. Null when the list is too short to make one.
 * `avoid`: answers that should have a rest, such as those of the last few puzzles, the newest last.
 */
export function makeCross(clues: readonly GridClue[], seed: number, opts: { avoid?: readonly string[] } = {}): GridPuzzle | null {
  const next = gridNumbers(seed);
  const list = gridPick(clues, seed, opts.avoid, next);
  if (list.length < GRID.fewest) return null;

  // Each word as numbers, 1 to 26, and where to find one: by a letter of it, and by two letters and how far apart
  // they are. The second is how a word that crosses two others at once is found without trying them all.
  const words = list.map(({ answer }) => Array.from({ length: answer.length }, (_, k) => answer.charCodeAt(k) - 64));
  const byLetter: number[][] = Array.from({ length: 27 }, () => []);
  const byPair = new Map<number, number[]>();
  const pairOf = (a: number, b: number, apart: number) => (a * 27 + b) * 9 + apart;
  words.forEach((word, w) => {
    for (let k = 0; k < word.length; k++) {
      byLetter[word[k]].push(w, k);
      for (let m = k + 2; m < word.length; m++) {
        const key = pairOf(word[k], word[m], m - k);
        const found = byPair.get(key);
        if (found) found.push(w, k);
        else byPair.set(key, [w, k]);
      }
    }
  });
  // Some words are liked a little more in this puzzle than in the next, or the same handy ones would always win.
  const liked = words.map(() => next() % 50);
  const clueWords = list.map(({ clue }) => ` ${gridBare(clue)} `);
  /** Two that should not meet in one puzzle: the clue of one gives the other away, or they begin alike (KING, KINGDOM). */
  const clash = (a: number, b: number) =>
    clueWords[a].includes(` ${list[b].answer} `) ||
    clueWords[b].includes(` ${list[a].answer} `) ||
    list[a].answer.startsWith(list[b].answer) ||
    list[b].answer.startsWith(list[a].answer);

  const wide = GRID.board;
  /**
   * Puts the words of `start` on an empty board, then the best one that fits, again and again, until none does.
   * Null when the words of `start` cannot stand like that on their own.
   */
  const lay = (start: readonly GridSpot[]): GridLayout | null => {
    /** 0 for an empty square, or its letter. And which words hold it: 1 one across, 2 one down, 3 both. */
    const cell: number[] = new Array(wide * wide).fill(0);
    const held: number[] = new Array(wide * wide).fill(0);
    const used: boolean[] = new Array(words.length).fill(false);
    const spots: GridSpot[] = [];
    let top: number = wide;
    let left: number = wide;
    let bottom = -1;
    let right = -1;
    const put = (w: number, r: number, c: number, down: boolean) => {
      const word = words[w];
      const step = down ? wide : 1;
      for (let k = 0, i = r * wide + c; k < word.length; k++, i += step) {
        cell[i] = word[k];
        held[i] |= down ? 2 : 1;
      }
      used[w] = true;
      spots.push({ w, r, c, down });
      top = Math.min(top, r);
      left = Math.min(left, c);
      bottom = Math.max(bottom, down ? r + word.length - 1 : r);
      right = Math.max(right, down ? c : c + word.length - 1);
    };

    // in the middle of the board, so that there is room on every side
    let r0: number = wide;
    let c0: number = wide;
    let r1 = -1;
    let c1 = -1;
    for (const s of start) {
      const more = words[s.w].length - 1;
      r0 = Math.min(r0, s.r);
      c0 = Math.min(c0, s.c);
      r1 = Math.max(r1, s.down ? s.r + more : s.r);
      c1 = Math.max(c1, s.down ? s.c : s.c + more);
    }
    const shiftR = GRID.side - ((r1 - r0 + 1) >> 1) - r0;
    const shiftC = GRID.side - ((c1 - c0 + 1) >> 1) - c0;
    for (const s of start) put(s.w, s.r + shiftR, s.c + shiftC, s.down);
    // Two words may lie side by side where a third runs across them both. With that third one gone, they may not.
    for (const { w, r, c, down } of spots) {
      const beside = down ? 1 : wide;
      for (let k = 0, i = r * wide + c; k < words[w].length; k++, i += down ? wide : 1) if (held[i] !== 3 && (cell[i - beside] || cell[i + beside])) return null;
    }

    const best = { w: -1, r: 0, c: 0, down: false, worth: 0 };
    /** Looks at one word in one place, and keeps it if it fits there and is worth more than the best so far. */
    const look = (w: number, r: number, c: number, down: boolean) => {
      if (used[w]) return;
      const word = words[w];
      const last = word.length - 1;
      if (Math.max(bottom, down ? r + last : r) - Math.min(top, r) >= GRID.side) return;
      if (Math.max(right, down ? c : c + last) - Math.min(left, c) >= GRID.side) return;
      const step = down ? wide : 1;
      const beside = down ? 1 : wide;
      const mine = down ? 2 : 1;
      let i = r * wide + c;
      // it may not run on from another word, or into one
      if (cell[i - step] || cell[i + word.length * step]) return;
      let crossed = 0;
      for (let k = 0; k <= last; k++, i += step) {
        if (cell[i]) {
          if (cell[i] !== word[k] || held[i] & mine) return;
          crossed++;
        } else if (cell[i - beside] || cell[i + beside]) {
          return; // side by side with another word, the two would spell something by accident
        }
      }
      // (not a word about its length: long words cross more as it is, and there are only a few very long ones to go round)
      const worth = crossed * 100 + liked[w] + (next() % 20);
      if (worth <= best.worth || spots.some(s => clash(s.w, w))) return;
      best.w = w;
      best.r = r;
      best.c = c;
      best.down = down;
      best.worth = worth;
    };

    while (spots.length < GRID.most) {
      best.w = -1;
      best.worth = 0;
      // first the words that would cross two others or more: along each row and column, every two letters that
      // belong only to words going the other way
      for (const down of [false, true]) {
        const other = down ? 1 : 2;
        for (let line = down ? left : top; line <= (down ? right : bottom); line++) {
          const from = down ? top : left;
          const to = down ? bottom : right;
          for (let a = from; a < to - 1; a++) {
            const ia = down ? a * wide + line : line * wide + a;
            if (held[ia] !== other) continue;
            for (let b = a + 2; b <= to; b++) {
              const ib = down ? b * wide + line : line * wide + b;
              if (held[ib] !== other) continue;
              const found = byPair.get(pairOf(cell[ia], cell[ib], b - a));
              if (!found) continue;
              for (let f = 0; f < found.length; f += 2) {
                if (down) look(found[f], a - found[f + 1], line, true);
                else look(found[f], line, a - found[f + 1], false);
              }
            }
          }
        }
      }
      // if there are none, a word that crosses one: a few looked at for each letter
      if (best.w < 0) {
        for (let r = top; r <= bottom; r++) {
          for (let c = left; c <= right; c++) {
            const i = r * wide + c;
            if (!cell[i] || held[i] === 3) continue;
            const found = byLetter[cell[i]];
            const many = found.length / 2;
            const from = next() % many;
            for (let f = 0; f < many && f < 7; f++) {
              const at = ((from + f) % many) * 2;
              if (held[i] === 1) look(found[at], r - found[at + 1], c, true);
              else look(found[at], r, c - found[at + 1], false);
            }
          }
        }
      }
      if (best.w < 0) break;
      put(best.w, best.r, best.c, best.down);
    }

    const crossings = spots.map(s => {
      let n = 0;
      for (let k = 0, i = s.r * wide + s.c; k < words[s.w].length; k++, i += s.down ? wide : 1) if (held[i] === 3) n++;
      return n;
    });
    // Good: many crossings, many words. Less good: words that hang by one letter, a big shape or a lopsided one, hardly
    // any short words or hardly any long ones, nearly all of them going the same way.
    const count = (ok: (s: GridSpot) => boolean) => spots.filter(ok).length;
    let score = crossings.reduce((sum, n) => sum + n, 0) * 5 + spots.length * 5;
    score -= crossings.filter(n => n < 2).length * 6;
    score -= (bottom - top + right - left) * 4 + Math.abs(bottom - top - (right - left)) * 6;
    score -= Math.max(0, 2 - count(s => words[s.w].length <= 4)) * 8;
    score -= Math.max(0, 2 - count(s => words[s.w].length >= 7)) * 8;
    score -= Math.max(0, Math.abs(spots.length - count(s => s.down) * 2) - 3) * 8;
    if (spots.length < GRID.fewest) score -= 1000;
    return { spots, crossings, score, cell, top, left, bottom, right };
  };

  // Begin with a long word, a few times over, and keep the best.
  const all = words.map((_, w) => w);
  const longer = all.filter(w => words[w].length >= 7);
  const first = longer.length ? longer : all;
  let best = lay([{ w: first[next() % first.length], r: 0, c: 0, down: false }])!;
  for (let i = 1; i < GRID.tries; i++) {
    const other = lay([{ w: first[next() % first.length], r: 0, c: 0, down: false }])!;
    if (other.score > best.score) best = other;
  }
  // Then mend it: lift out one to five words, mostly those with the fewest crossings, and see what fits instead.
  for (let i = 0; i < GRID.mends; i++) {
    const { spots, crossings, score } = best;
    const lifted = new Set<number>();
    for (let k = next() % 5; k >= 0; k--) {
      const a = next() % spots.length;
      const b = next() % spots.length;
      lifted.add(crossings[b] < crossings[a] ? b : a);
    }
    const other = lay(spots.filter((_, k) => !lifted.has(k)));
    if (other && other.score >= score && gridInOnePiece(other.cell, wide)) best = other;
  }
  if (best.score < 0) return null;

  // Half the puzzles are turned over along the diagonal, or the long first word would nearly always lie across.
  const { cell, top, left } = best;
  const turned = next() % 2 === 1;
  const tall = (turned ? best.right - left : best.bottom - top) + 1;
  const broad = (turned ? best.bottom - top : best.right - left) + 1;
  const rows = Array.from({ length: tall }, (_, r) =>
    Array.from({ length: broad }, (_2, c) => {
      const letter = turned ? cell[(top + c) * wide + left + r] : cell[(top + r) * wide + left + c];
      return letter ? String.fromCharCode(64 + letter) : '.';
    }).join(''),
  );
  const clueOf = new Map(list.map(item => [item.answer, item]));
  const named = (word: GridWord): GridWord => {
    const item = clueOf.get(word.answer);
    const ref = item && typeof item.ref === 'string' && item.ref.length <= GRID.ref ? item.ref : '';
    return { ...word, clue: item ? item.clue : '', ...(ref ? { ref } : null) };
  };
  const { across, down } = gridWords(rows);
  const made = { rows, across: across.map(named), down: down.map(named) };
  return problem(made) ? null : made;
}

/**
 * What is wrong with a finished puzzle, in a few words, or null when it is right. Strict, and safe with anything at
 * all: it is used on what the server sends and on what was saved on the phone.
 */
export function problem(cross: unknown): string | null {
  if (!cross || typeof cross !== 'object') return 'not a puzzle';
  const { rows, across, down } = cross as { rows?: unknown; across?: unknown; down?: unknown };
  if (!Array.isArray(rows) || rows.length < GRID.short || rows.length > GRID.side) return 'the number of rows';
  const wide = typeof rows[0] === 'string' ? rows[0].length : 0;
  if (wide < GRID.short || wide > GRID.side) return 'the number of columns';
  for (const row of rows) {
    if (typeof row !== 'string' || row.length !== wide) return 'rows of different lengths';
    if (!/^[A-Z.]+$/.test(row)) return 'something that is not a letter';
  }
  const grid = rows as string[];
  const edges = [grid[0], grid[grid.length - 1], grid.map(row => row[0]).join(''), grid.map(row => row[wide - 1]).join('')];
  if (edges.some(edge => /^\.+$/.test(edge))) return 'an empty edge';

  if (!Array.isArray(across) || !Array.isArray(down)) return 'no lists of answers';
  const many = across.length + down.length;
  if (many < GRID.fewest || many > GRID.most) return 'the number of answers';
  const stands = gridWords(grid);
  const answers = new Set<string>();
  const clues = new Set<string>();
  for (const [given, there] of [[across, stands.across], [down, stands.down]] as [unknown[], GridWord[]][]) {
    // every word in the squares is in the list, in the same order, and nothing else is
    if (given.length !== there.length) return 'the squares and the answers do not agree';
    for (let i = 0; i < given.length; i++) {
      const word = given[i] as GridWord | null;
      const want = there[i];
      if (!word || typeof word !== 'object') return 'an answer that is not one';
      if (word.answer !== want.answer || word.r !== want.r || word.c !== want.c) return `${want.answer} is not where it says`;
      if (word.n !== want.n) return `${want.answer} has the wrong number`;
      if (want.answer.length < GRID.short) return `${want.answer} is too short`;
      if (typeof word.clue !== 'string' || !word.clue.trim() || word.clue.length > GRID.clue) return `the clue for ${want.answer}`;
      if (word.ref !== undefined && (typeof word.ref !== 'string' || !word.ref || word.ref.length > GRID.ref)) return `the verse for ${want.answer}`;
      const clue = gridBare(word.clue);
      if (answers.has(want.answer)) return `${want.answer} comes twice`;
      if (clues.has(clue)) return `${want.answer} shares its clue`;
      answers.add(want.answer);
      clues.add(clue);
    }
  }
  // a letter in two words is a crossing; every word needs one, and every letter needs a word
  const holds = grid.map(row => Array.from({ length: row.length }, () => 0));
  const squares = (word: GridWord, isDown: boolean) => Array.from({ length: word.answer.length }, (_, k) => (isDown ? [word.r + k, word.c] : [word.r, word.c + k]));
  for (const word of stands.across) for (const [r, c] of squares(word, false)) holds[r][c]++;
  for (const word of stands.down) for (const [r, c] of squares(word, true)) holds[r][c]++;
  for (let r = 0; r < grid.length; r++) for (let c = 0; c < wide; c++) if (grid[r][c] !== '.' && !holds[r][c]) return 'a letter on its own';
  const crosses = (word: GridWord, isDown: boolean) => squares(word, isDown).some(([r, c]) => holds[r][c] === 2);
  for (const word of stands.across) if (!crosses(word, false)) return `${word.answer} crosses nothing`;
  for (const word of stands.down) if (!crosses(word, true)) return `${word.answer} crosses nothing`;
  if (!gridInOnePiece(Array.from(grid.join('.') + '.', letter => letter !== '.'), wide + 1)) return 'two puzzles in one';
  return null;
}
// </grid>

Deno.serve((req: Request) => handle(req, name => Deno.env.get(name)));
