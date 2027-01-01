// The Quests page is a road that runs down through the day, and this is everything about it that can be said without
// drawing it: the order of the places, where your pal stands, what each sign and button says, which Bible story waits
// at the fork, and how far this week's journey has come. What the page knows and does is in src/lib/useQuestRoad.ts,
// and what is drawn is in src/app/quests.tsx and src/components/pets/quests.
// The quests themselves, what is saved, and what the server counts are in src/lib/quests.ts.
// No React in here: tests/quests-road.test.cjs runs it as it is.

import type { TrinketStatus } from './trinkets';
import { findBibleReference } from './bibleReferences';
import type { QuestCategory } from './questPool';
import { CATEGORIES, CATEGORY_INFO, type DailyQuest, type Journey, MAX_REROLLS, QUEST_XP, type QuestStatus } from './quests';

/* ------------------------------ the places ------------------------------ */

/** The places with a quest: the day's four, and the harder road for whoever wants it. */
export type QuestStop = QuestCategory | 'bonus';
/** `rest`: halfway, by a pool, a signpost with two games on it for whoever feels like one. */
export type StopId = 'home' | QuestStop | 'rest' | 'town';

/** From the top of the page to the foot. */
export const ROAD: readonly StopId[] = ['home', 'prayer', 'scripture', 'rest', 'service', 'daily', 'bonus', 'town'];
/** The four that are counted. Nothing else on the road ever is. */
export const LANTERNS: readonly QuestCategory[] = CATEGORIES;

/** Which side of the road a place's board stands on. The road crosses over between every two of them. */
export const sideOf = (stop: StopId): 'left' | 'right' => (ROAD.indexOf(stop) % 2 ? 'left' : 'right');

type StatusOf = (stop: QuestStop) => QuestStatus;

/** The next place without a light after this one. When there is none farther on, the first one that was passed by. */
function nextDark(status: StatusOf, after: QuestCategory): StopId {
  const from = LANTERNS.indexOf(after) + 1;
  return [...LANTERNS.slice(from), ...LANTERNS.slice(0, from)].find(s => status(s) !== 'done') ?? 'town';
}

/**
 * Where your pal stands when the page opens, worked out from what is kept, so that the road is as you left it: at the
 * quest you took last and have not finished, or else at the next one after the last lantern. On a fresh day it is at
 * home, and when all four are lit it has come to the foot of the town's hill. `taken`: the places in the order they were
 * taken today.
 */
export function standsAt(status: StatusOf, taken: readonly QuestStop[]): StopId {
  const begun = [...taken].reverse().find(s => status(s) === 'active') ?? [...LANTERNS, 'bonus' as const].find(s => status(s) === 'active');
  if (begun) return begun;
  const lit = LANTERNS.filter(s => status(s) === 'done');
  if (lit.length) return nextDark(status, lit[lit.length - 1]);
  return status('bonus') === 'done' ? 'bonus' : 'home';
}

/** Where it goes when the quest at `stop` is finished. After the harder road it stays and gets its breath back. */
export function goesOnTo(status: StatusOf, stop: QuestStop): StopId {
  if (stop === 'bonus') return LANTERNS.every(s => status(s) === 'done') ? 'town' : 'bonus';
  return nextDark(s => (s === stop ? 'done' : status(s)), stop);
}

/** The one place whose button is painted: where your pal stands, if there is something to do there, or else the next. */
export function nextToDo(status: StatusOf, stands: StopId): QuestStop | null {
  if ((stands === 'bonus' || LANTERNS.includes(stands as QuestCategory)) && status(stands as QuestStop) !== 'done') return stands as QuestStop;
  return LANTERNS.find(s => status(s) !== 'done') ?? null;
}

/* ------------------------------ what your pal says ------------------------------ */

/** The time of day with its minutes, for the light on the road: 9.5 is half past nine. */
export const hourOf = (now: Date): number => now.getHours() + now.getMinutes() / 60;

export function greeting(hour: number, lit: number): string {
  if (lit >= LANTERNS.length) return 'All four lanterns are lit. Rest now, faithful one. Tomorrow brings a new road.';
  if (hour < 12) return 'Good morning, traveler. Pick a place, and I will come with you.';
  if (hour < 18) return 'Peace to you, traveler. The road is open. Pick one step for today.';
  return 'The lamps are lit, traveler. One small step still fits into today.';
}

const CHEERS = [
  'Well done, faithful one. Your light grows brighter.',
  'That is how roads are walked: one faithful step.',
  'I saw that. Heaven did too.',
  'Small and steady. The lantern burns a little brighter.',
] as const;

export const SAID = {
  taken: 'A worthy path. Go gently. I will keep the lantern lit.',
  swapped: 'Then take this road instead. Every path leads home.',
  noMoreSwaps: 'Let us keep to this road today.',
  evening: 'Another evening on the road. He walks beside us, even unseen.',
  arrived: 'You walked the whole road. \u201CDid not our heart burn within us?\u201D The Pilgrim\u2019s lantern is yours.',
} as const;

/** When a quest is finished. `left` is how many of the four are still to do, and `nth` which cheer comes round. */
export function finished(stop: QuestStop, left: number, nth: number): string {
  if (stop === 'bonus') return 'A hard road, bravely walked. That one counts for a great deal.';
  if (left === 0) return 'Every quest is complete. Rest now, faithful one. Tomorrow brings a new road.';
  return CHEERS[nth % CHEERS.length];
}

/** A new level, a new keepsake, or both at once. Null when it is neither. */
export function wonWords(name: string, level: number | null, keepsake: string | null): string | null {
  if (level && keepsake) return `${name} reached level ${level}, and the ${keepsake} is yours. It waits on your shelf.`;
  if (level) return `${name} reached level ${level}! We have grown together, and the road ahead shines brighter.`;
  if (keepsake) return `A new keepsake: the ${keepsake} is yours. It waits on your shelf.`;
  return null;
}

/* ------------------------------ the top of the road ------------------------------ */

const COUNTED = ['', 'One', 'Two', 'Three'] as const;
/** The line under the title: how many of the four are lit. */
export function lanternLine(lit: number): string {
  if (lit <= 0) return 'Four small lanterns. Even one is plenty.';
  if (lit >= LANTERNS.length) return 'All four lanterns are lit.';
  return `${COUNTED[lit]} of four lanterns ${lit === 1 ? 'is' : 'are'} lit.`;
}

/** What the guide is called: a young one is a pilgrim, and a grown one has walked the road before. */
export const guideName = (name: string, stage: number): string => (stage === 1 ? `${name} the Pilgrim` : `Elder ${name}`);

/** Things said one after the other, for a screen reader: each of them ends, and ends once. */
export const spoken = (...parts: readonly (string | undefined)[]): string =>
  parts.flatMap(part => (part ? [/[.!?\u2026][\u201D\u2019)]*$/.test(part) ? part : `${part}.`] : [])).join(' ');

/* ------------------------------ a place and its sign ------------------------------ */

/** A quest's words with the apostrophes as they are printed. */
const printed = (text: string): string => text.replace(/([A-Za-z])'/g, '$1\u2019');
export const wordsOf = (quest: Pick<DailyQuest, 'text'>): string => printed(quest.text);

/** The Bible passages a quest sends you to, for the line under its words. Left out when the words have said it already. */
export function passagesOf(quest: Pick<DailyQuest, 'text' | 'reading'>): string | undefined {
  const more = quest.reading?.filter(passage => !quest.text.includes(passage)) ?? [];
  return more.length ? more.join(' \u00B7 ') : undefined;
}

/** How many days this week have a finished quest of this kind. Never a word about the days that have none. */
export function rhythmWords(category: QuestCategory, days: number): string {
  const { ring } = CATEGORY_INFO[category];
  if (days <= 0) return ring;
  if (days >= 7) return `${ring}, every day this week`;
  return `${ring}, ${days} ${days === 1 ? 'day' : 'days'} this week`;
}

/** Under the sign of the day's bonus challenge, where the others have their days. Sundays have one of their own. */
export const bonusWords = (quest: Pick<DailyQuest, 'tier'>): string => (quest.tier === 'S' ? 'A Sabbath challenge, if you like' : 'A harder road, if you like');

/** What it is worth, and the keepsake it counts toward while there is one left to earn. */
export function worthWords(quest: DailyQuest, keepsake?: string): string {
  const parts = [`${QUEST_XP[quest.tier]} XP`];
  if (quest.slot === 'bonus') parts.push(`a day of ${CATEGORY_INFO[quest.category].ring.toLowerCase()}`);
  const worth = parts.join(' and ');
  return keepsake ? `${worth}, toward ${keepsake}` : worth;
}

export type SignButton = { label: string; /** In full, for somebody who cannot see which sign it hangs under. */ said: string };
export type SignButtons = {
  /** What to do next here. Left out once it is done. */
  action?: SignButton & { does: 'take' | 'read' | 'finish' };
  /** Asks for another quest in this place, while there are any left to ask for. */
  other?: SignButton & { note: string };
  /** Opens the passage again. */
  read?: SignButton;
};

/** The buttons under a sign, for each state the quest can be in. `swaps` is how often another one was asked for. */
export function buttonsFor(quest: DailyQuest, status: QuestStatus, swaps: number): SignButtons {
  const passages = quest.reading ?? [];
  const words = wordsOf(quest);
  const again: SignButton | undefined = passages.length
    ? { label: passages.length === 1 ? 'Read it again' : 'Read them again', said: `Read ${passages.join(', ')}` }
    : undefined;
  if (status === 'done') return { read: again };
  if (status === 'active') return { action: { label: 'I did it', said: `I did it: ${words}`, does: 'finish' }, read: again };
  const left = MAX_REROLLS - swaps;
  return {
    action: again ? { label: 'Read now', said: `${again.said} now: ${words}`, does: 'read' } : { label: 'I\u2019ll do this', said: `I\u2019ll do this: ${words}`, does: 'take' },
    other: left > 0 ? { label: 'Another path', note: `${left} left`, said: `Ask for another path instead of: ${words} ${left} left today.` } : undefined,
  };
}

/** A sign's state in words, for somebody who cannot see its lantern. */
export const STATE_WORDS: Readonly<Record<QuestStatus, string>> = { new: 'Not begun.', active: 'You are on it.', done: 'Done. Its lantern is lit.' };

/* ------------------------------ the fork ------------------------------ */

// Once a day the road forks, and you choose what happened next in a Bible story: the sign opens Crossroads at that story.
// It suits the week's journey, and each day of the week has another one. Their names, where they are from, and the first
// question each of them asks are written down here, so that the page does not load all the stories only to put a name on
// a sign. (tests/quests-road.test.cjs holds them against src/games/packs/road.ts.)
const STORIES: Readonly<Record<string, readonly [passage: string, question: string]>> = {
  'Peter on the water': ['Matthew 14:24-33', 'What does Peter do?'],
  'Jonah buys a ticket': ['Jonah 1:1-17', 'What does Jonah do?'],
  'Zacchaeus up a tree': ['Luke 19:1-10', 'What does Zacchaeus do?'],
  'David and his very big problem': ['1 Samuel 17:1-50', 'What does the boy David do?'],
  'Martha\u2019s kitchen': ['Luke 10:38-42', 'What does Martha do?'],
  'Balaam\u2019s donkey': ['Numbers 22:21-35', 'What does the donkey do?'],
  'The hole in the roof': ['Mark 2:1-12', 'What do the four of you do?'],
  'Ruth at the fork in the road': ['Ruth 1:6-22', 'What do they do?'],
  'Rhoda at the gate': ['Acts 12:5-17', 'What does Rhoda do?'],
  'Gideon\u2019s shrinking army': ['Judges 7:1-22', 'What does Gideon do?'],
  'One sheep short': ['Luke 15:3-7', 'What does the shepherd do?'],
  'Samuel hears his name': ['1 Samuel 3:1-21', 'What does he do?'],
  'Breakfast on the beach': ['John 21:1-14', 'What do you all shout back?'],
  'Esther goes to see the king': ['Esther 5:1-8', 'What does Esther do?'],
  'The road to Jericho': ['Luke 10:30-37', 'What does the priest do?'],
  'Noah waits for the dove': ['Genesis 8:1-19', 'How does Noah find out?'],
  'Night shift at Bethlehem': ['Luke 2:8-20', 'What do you all do?'],
  'Moses and the burning bush': ['Exodus 3:1-12', 'What does Moses do?'],
  'The boy with five loaves': ['John 6:1-14', 'What does Philip do?'],
  'Naaman and the muddy river': ['2 Kings 5:1-16', 'What does Naaman do?'],
  'Following the star': ['Matthew 2:1-12', 'What do they do?'],
  'Elijah and the still small voice': ['1 Kings 19:1-21', 'What does Elijah do?'],
  'The son who came home': ['Luke 15:11-24', 'What does he do?'],
  'Nehemiah\u2019s wall': ['Nehemiah 6:1-16', 'What does Nehemiah do?'],
};

/** For each journey, a story for every day of its week, Monday first. */
const ALONG: Readonly<Record<string, readonly string[]>> = {
  // where God walked beside you
  'The Road to Emmaus': ['Breakfast on the beach', 'Peter on the water', 'Following the star', 'The boy with five loaves', 'Moses and the burning bush', 'Samuel hears his name', 'Night shift at Bethlehem'],
  // pilgrims going up: help from the hills, waiting, tears that turn to joy
  'Songs of Ascent': ['Nehemiah\u2019s wall', 'Elijah and the still small voice', 'Noah waits for the dove', 'David and his very big problem', 'Moses and the burning bush', 'Following the star', 'The hole in the roof'],
  // love, joy, peace, patience, kindness
  'Fruit of the Spirit': ['The road to Jericho', 'Zacchaeus up a tree', 'Martha\u2019s kitchen', 'Noah waits for the dove', 'The boy with five loaves', 'Ruth at the fork in the road', 'The hole in the roof'],
  // what was lost, and the joy of finding it
  'Lost and Found': ['One sheep short', 'The son who came home', 'Zacchaeus up a tree', 'Jonah buys a ticket', 'The hole in the roof', 'Breakfast on the beach', 'Naaman and the muddy river'],
  // a lamp that is not hidden, a worry handed over, a house on a rock
  'Salt and Light': ['Gideon\u2019s shrinking army', 'Martha\u2019s kitchen', 'The road to Jericho', 'The boy with five loaves', 'Peter on the water', 'Esther goes to see the king', 'Nehemiah\u2019s wall'],
  // loyalty, kindness, a home made new
  'Where You Go': ['Ruth at the fork in the road', 'The son who came home', 'Naaman and the muddy river', 'Rhoda at the gate', 'Esther goes to see the king', 'Samuel hears his name', 'Balaam\u2019s donkey'],
};

/** A story's name as the game keeps it (idOf in src/games/crossroads/rules.ts), and the name alone. */
const idOfStory = (title: string): string => `${title}|${STORIES[title][0]}`;
const titleIn = (id: string): string => id.split('|')[0];

/** What the phone keeps about Crossroads, as src/games/crossroads/rules.ts reads it (only the part that is needed here). */
type Walked = { read: readonly string[]; now: { id: string; picks: readonly number[]; told: boolean } | null };

export type Fork = {
  /** Opens the game there. Left out when every story has been walked: then the game knows best which one comes next. */
  story?: string;
  /** What stands on the sign: a story's name, and a line under it. */
  words: string;
  line?: string;
  button: string;
  /** A story was walked to its end today. It lights nothing and counts for nothing: it is only good to know. */
  walked: boolean;
};

const AT_THE = ['first', 'second', 'third'] as const;
const quoted = (title: string): string => `\u201C${title}\u201D`;

/**
 * What the sign at the fork says. A story left in the middle comes first: it is still standing there. After one has been
 * walked today the fork only says so. Otherwise it is the story for this day of the week's journey, or the next of them
 * that has not been read.
 */
export function forkFor(journey: Pick<Journey, 'title'>, day: string, saved: Walked, walkedToday: boolean): Fork {
  const { now, read } = saved;
  if (now && !now.told) {
    const at = AT_THE[now.picks.length];
    return { story: now.id, words: quoted(titleIn(now.id)), line: at ? `You stopped at the ${at} fork.` : 'You walked it to the end. What really happened?', button: at ? 'Carry on' : 'Find out', walked: false };
  }
  const last = read[read.length - 1];
  if (walkedToday && last) return { words: `You walked ${quoted(titleIn(last))} today.`, button: 'Another story', walked: true };
  const week = ALONG[journey.title] ?? [];
  const monday = (new Date(`${day}T12:00:00`).getDay() + 6) % 7;
  const from = week.length ? monday % week.length : 0;
  const next = [...week.slice(from), ...week.slice(0, from), ...Object.keys(STORIES)].find(title => !read.includes(idOfStory(title)));
  if (!next) return { words: 'A Bible story', line: 'You say what happens next.', button: 'Choose', walked: false };
  return { story: idOfStory(next), words: quoted(next), line: STORIES[next][1], button: 'Choose', walked: false };
}

/* ------------------------------ this week's journey ------------------------------ */

/** Five evenings, any five of the week. */
export const EVENINGS = 5;
/** What the last of them adds, on top of its own (public.complete_quest in the database). */
export const JOURNEY_XP = 80;

export type JourneyNow = {
  steps: number;
  arrived: boolean;
  /** What to think about, and when. Nothing once you have arrived. */
  prompt?: { when: string; text: string };
  /** The passage behind "Read": tonight's own when it has one, or else the whole journey's. */
  passage: string;
  button: { label: string; off: boolean };
  /** How far along it is, in words. */
  so: string;
  reward: string;
};

export function journeyNow(journey: Journey, done: number, reflectedToday: boolean): JourneyNow {
  const steps = Math.max(0, Math.min(EVENINGS, done));
  const arrived = steps >= EVENINGS;
  const text = journey.prompts[Math.min(steps, EVENINGS - 1)];
  return {
    steps,
    arrived,
    prompt: arrived ? undefined : { when: reflectedToday ? 'Next time' : 'Tonight', text },
    passage: arrived ? journey.ref : (findBibleReference(text) ?? journey.ref),
    button: { label: arrived ? 'You are here' : reflectedToday ? 'Reflected today' : 'Reflect tonight', off: arrived || reflectedToday },
    so: arrived ? 'All five evenings walked.' : steps === 0 ? 'Five evenings, any five this week.' : `${steps} of ${EVENINGS} evenings walked.`,
    reward: arrived ? 'The Pilgrim\u2019s lantern hangs in your nook now.' : `At the top: ${JOURNEY_XP} XP, and the Pilgrim\u2019s lantern for your nook.`,
  };
}

/* ------------------------------ keepsakes ------------------------------ */

const share = (t: TrinketStatus): number => (t.progress && t.progress[1] > 0 ? t.progress[0] / t.progress[1] : 0);

/** The keepsakes that quests can earn and that are nearest to being yours. */
export const nearest = (trinkets: readonly TrinketStatus[], most = 3): TrinketStatus[] =>
  trinkets.filter(t => t.quest && !t.earned).sort((a, b) => share(b) - share(a)).slice(0, most);

/** The level once so much XP has been added, if it is a new one. */
export function newLevel(before: number, xp: number, perLevel: number): number | null {
  const level = (n: number) => 1 + Math.floor(n / perLevel);
  return level(before + xp) > level(before) ? level(before + xp) : null;
}
