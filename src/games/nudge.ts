// The morning nudge: "Fresh manna", at a time you choose. Only for whoever asks for it: in Notification settings, or by
// the one question on Manna's ending the third day somebody finishes it. It is never asked twice.
//
// It is set on the phone itself, with no server: a week of them ahead, and filled up again each time the app opens.
// So for somebody who stays away it goes quiet by itself after a week. The one for today is taken back as soon as
// today's word is finished. All of them are taken back when it is switched off, when nobody is signed in any more (so
// also when an account is deleted), and when the phone no longer lets the app send notifications.
//
// An iPhone holds 64 waiting notifications for an app and drops the rest without a word. These are seven, and fewer
// when something else ever needs the room.

import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Notifications from 'expo-notifications';
import { AndroidImportance } from 'expo-notifications';
import { useEffect, useSyncExternalStore } from 'react';
import { Platform } from 'react-native';

import { isDay, isRecord, parseSaved } from '@/experiments/saved';
import { onForget } from '@/lib/forget';

import { dayNumber, localDay, turnFor } from './day';

/* ------------------------------ what it says ------------------------------ */

export const TITLE = 'Fresh manna';
/** None of them has a five-letter word in it that stands in the Bible: it could be the day's. None says you missed anything. */
export const LINES: readonly string[] = [
  'It came down overnight. Your pal is already sniffing at it.',
  'Six tries, a cup of something warm, and you.',
  'A new one is on the ground. Come with a basket.',
  'Good morning. Somebody left a word out for you.',
  'It has only just landed. Come and gather.',
  'Two minutes, one word, and a verse to take with you.',
  'Your pal has been up for ages. Come and see.',
  'Somewhere in the Bible is a word for today.',
  'The dew is gone, and look what it left.',
  'No hurry. It keeps all day.',
  'One little word before the big day.',
  'Something new to chew on.',
  'Your pal has seen it already, and is trying not to tell.',
  'A verse is hiding behind a single word.',
  'Slippers are fine. Nobody is looking.',
  'Enough for one day, as ever.',
  'Just a little one, to wake up with.',
  'The ravens say it is a good one.',
  'Breakfast for the soul, in six tries or less.',
  'Come as you are, hair and all.',
];
/** The line for a day. They all go by before one comes back, so it is never the same two days running. */
export const lineOn = (day: string): string => LINES[turnFor(dayNumber(day), LINES.length, 11)];

/* ------------------------------ when it comes ------------------------------ */

/** How many days ahead. */
export const DAYS = 7;
/** How many waiting notifications there may be in all, this app's others included. */
const MOST = 60;
/** Eight in the morning, until you choose another time. */
export const EIGHT = { hour: 8, minute: 0 } as const;

export type Coming = { id: string; day: string; at: Date; body: string };
const OURS = 'manna-';

/**
 * The next ones from `now` on, by the clock of wherever the phone is. `done`: today's word is finished, so today's is
 * left out. `others` is how many notifications of other kinds are waiting.
 * (Setting the clock forward can skip a time in the night, like 02:30. The phone's own calendar then moves it on.)
 */
export function coming({ now, hour, minute, done, others = 0 }: { now: Date; hour: number; minute: number; done: boolean; others?: number }): Coming[] {
  const room = Math.min(DAYS, Math.max(0, MOST - others));
  const out: Coming[] = [];
  for (let k = done ? 1 : 0; out.length < room && k <= DAYS; k++) {
    const at = new Date(now.getFullYear(), now.getMonth(), now.getDate() + k, hour, minute);
    if (at.getTime() <= now.getTime()) continue;
    // the day it is for, which stays the same whatever the clock does in the night
    const day = localDay(new Date(now.getFullYear(), now.getMonth(), now.getDate() + k, 12));
    out.push({ id: `${OURS}${day}-${Math.round(at.getTime() / 60000)}`, day, at, body: lineOn(day) });
  }
  return out;
}

/* ------------------------------ what is kept on the phone ------------------------------ */

export type Nudge = {
  /**
   * The account that wants it, or '' when it is off. Somebody else on this phone has not asked for it. (It can be wanted
   * while the phone allows no notifications: then there are none, until it does.)
   */
  who: string;
  hour: number;
  minute: number;
  /** It has been asked and answered, or the switch has been used: no more questions. */
  asked: boolean;
  /** On how many days the day's word has been finished, and the last of them. */
  times: number;
  last: string;
};

const whole = (v: unknown, below: number, otherwise: number): number => (Number.isInteger(v) && (v as number) >= 0 && (v as number) < below ? (v as number) : otherwise);
export function readNudge(raw: unknown): Nudge {
  const r = isRecord(raw) ? raw : {};
  return {
    who: typeof r.who === 'string' ? r.who : '',
    hour: whole(r.hour, 24, EIGHT.hour),
    minute: whole(r.minute, 60, EIGHT.minute),
    asked: r.asked === true,
    times: whole(r.times, 1e6, 0),
    last: isDay(r.last) ? r.last : '',
  };
}

/** The day's word is finished. The same day counts once, however often its ending is looked at. */
export const counted = (n: Nudge, day: string): Nudge => (n.last === day ? n : { ...n, times: n.times + 1, last: day });
const ASK_ON = 3;
/** Whether the question is on this day's ending: on the third day only. Nobody who let it go by is asked again. */
export const isAsking = (n: Nudge, day: string): boolean => !n.asked && !n.who && n.times === ASK_ON && n.last === day;

const KEY = 'saint.games.nudge';
type State = {
  nudge: Nudge;
  ready: boolean;
  /** Whether the phone lets the app send notifications. Null until it has been looked at. */
  allowed: boolean | null;
};
let state: State = { nudge: readNudge(null), ready: false, allowed: null };
const listeners = new Set<() => void>();
function put(change: Partial<State>) {
  state = { ...state, ...change };
  listeners.forEach(f => f());
}
function save(nudge: Nudge) {
  put({ nudge });
  return AsyncStorage.setItem(KEY, JSON.stringify(nudge)).catch(() => {});
}
let reading: Promise<void> | null = null;
function read(): Promise<void> {
  reading ??= AsyncStorage.getItem(KEY)
    .catch(() => null)
    .then(raw => put({ nudge: readNudge(parseSaved(raw)), ready: true }));
  return reading;
}
onForget(() => {
  reading = null;
  put({ nudge: readNudge(null), ready: false });
});

/* ------------------------------ setting them ------------------------------ */

/** There are no notifications like this in a browser. */
export const CAN_NUDGE = Platform.OS !== 'web';

async function look(): Promise<boolean> {
  const allowed = CAN_NUDGE && (await Notifications.getPermissionsAsync()).status === 'granted';
  if (allowed !== state.allowed) put({ allowed });
  return allowed;
}

async function set({ id, at, body }: Coming) {
  await Notifications.scheduleNotificationAsync({
    identifier: id,
    content: { title: TITLE, body, data: { type: 'manna' }, sound: 'default' },
    trigger:
      Platform.OS === 'ios'
        ? // by the clock on the wall, so that it still comes at eight after a flight
          {
            type: Notifications.SchedulableTriggerInputTypes.CALENDAR,
            year: at.getFullYear(),
            month: at.getMonth() + 1,
            day: at.getDate(),
            hour: at.getHours(),
            minute: at.getMinutes(),
          }
        : { type: Notifications.SchedulableTriggerInputTypes.DATE, date: at, channelId: 'manna' },
  });
}

/** Makes what is waiting on the phone the same as what should be: takes back what should not, and adds what is missing. */
async function sort(who: string) {
  if (!CAN_NUDGE) return;
  await read();
  const waiting = await Notifications.getAllScheduledNotificationsAsync();
  const ours = waiting.filter(n => n.identifier.startsWith(OURS));
  const { nudge } = state;
  let want: Coming[] = [];
  if (nudge.who && nudge.who === who && (await look())) {
    const now = new Date();
    const played = parseSaved(await AsyncStorage.getItem('saint.games.played'));
    const done = isRecord(played) && played.manna === localDay(now);
    want = coming({ now, hour: nudge.hour, minute: nudge.minute, done, others: waiting.length - ours.length });
  }
  for (const n of ours) if (!want.some(w => w.id === n.identifier)) await Notifications.cancelScheduledNotificationAsync(n.identifier);
  const missing = want.filter(w => !ours.some(n => n.identifier === w.id));
  if (missing.length && Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('manna', { name: TITLE, importance: AndroidImportance.DEFAULT });
  }
  for (const w of missing) await set(w);
}

let asked: string | null = null;
let sorting: Promise<void> | null = null;
async function sortAll() {
  try {
    while (asked !== null) {
      const who = asked;
      asked = null;
      await sort(who);
    }
  } catch {
    // the next time the app opens
  } finally {
    sorting = null;
  }
}
/**
 * Call when the app opens or is taken out again, and when somebody signs in or out (`who` is the account, '' for nobody).
 * Also after a word is finished. Costs one look at what is waiting when there is nothing to change. Never two at once: what is asked for
 * meanwhile (a time being chosen on a wheel) is done once more at the end.
 */
export function keepNudges(who: string): Promise<void> {
  asked = who;
  sorting ??= sortAll();
  return sorting;
}

/**
 * Switches it on, and asks the phone for leave if that has not been done. False when the phone says no. The yes is kept
 * all the same: once notifications are allowed in the phone's own settings, they come (keepNudges).
 */
export async function nudgeOn(who: string, time?: { hour: number; minute: number }): Promise<boolean> {
  await read();
  let allowed = false;
  try {
    allowed = (await look()) || (CAN_NUDGE && (await Notifications.requestPermissionsAsync()).status === 'granted');
  } catch {
    // the phone cannot be asked
  }
  put({ allowed });
  // (answered, whatever the phone says: the question does not come back)
  await save({ ...state.nudge, ...time, asked: true, who });
  await keepNudges(who);
  return allowed;
}

/** Switches it off. Also the answer "No thanks". */
export async function nudgeOff(): Promise<void> {
  await read();
  await save({ ...state.nudge, asked: true, who: '' });
  await keepNudges('');
}

export async function nudgeAt(who: string, hour: number, minute: number): Promise<void> {
  await read();
  await save({ ...state.nudge, hour, minute });
  await keepNudges(who);
}

/** Today's word is finished: that counts, and today's nudge is no longer needed. */
export async function mannaFinished(who: string, day: string): Promise<void> {
  await read();
  const next = counted(state.nudge, day);
  if (next !== state.nudge) await save(next);
  await keepNudges(who);
}

/** How the nudge stands for this account. */
export function useNudge(who: string): Nudge & { on: boolean; ready: boolean } {
  const s = useSyncExternalStore(
    f => {
      listeners.add(f);
      return () => void listeners.delete(f);
    },
    () => state,
    () => state,
  );
  useEffect(() => {
    read();
  }, []);
  return { ...s.nudge, on: !!who && s.nudge.who === who && s.allowed !== false, ready: s.ready };
}
