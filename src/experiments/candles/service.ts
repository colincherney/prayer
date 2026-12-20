// Candle wall data. A small service so the screen doesn't care where candles live.
// Today: your own candles are kept on this phone, and everyone else's are a stand-in drawn from the clock
// (see SUPABASE_TODO.md, "Candle wall", for the shared table this would read instead).

import AsyncStorage from '@react-native-async-storage/async-storage';

import { parseSaved, savedList, savedMarks } from '@/experiments/saved';

import { addDay, readDays } from './daily';

export const BURN_MS = 24 * 60 * 60 * 1000;
export const MAX_MINE = 3;

export const INTENTIONS = [
  'for healing',
  'for a family',
  'in thanksgiving',
  'for someone grieving',
  'for peace',
  'for guidance',
  'for a friend',
  'for the world',
] as const;
export type Intention = (typeof INTENTIONS)[number];

export type Candle = {
  id: string;
  intent: Intention;
  litAt: number;
  mine: boolean;
  /** Your private words. Only ever on your own candles, and never leaves the phone. */
  note?: string;
  /** How many times someone stopped to pray at it. */
  prayers: number;
  /** You have prayed at this one. */
  prayedByMe: boolean;
};

export interface CandleService {
  list(now: number): Promise<Candle[]>;
  light(intent: Intention, note: string | undefined, now: number): Promise<Candle>;
  prayAt(id: string): Promise<void>;
}

type Stored = { id: string; intent: Intention; litAt: number; note?: string; prayers: number };
const MINE_KEY = 'saint.labs.candles.mine';
const PRAYED_KEY = 'saint.labs.candles.prayed';

/** 0..1, the same every time for the same n. */
export function hash01(n: number): number {
  const x = Math.sin(n * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
}

const SLOT_MS = 40 * 60 * 1000;

/** Everyone else's candles: one may have been lit in each 40-minute slot of the past day. Stable as time passes. */
export function standInCandles(now: number): Omit<Candle, 'prayedByMe'>[] {
  const out: Omit<Candle, 'prayedByMe'>[] = [];
  const lastSlot = Math.floor(now / SLOT_MS);
  const slots = Math.ceil(BURN_MS / SLOT_MS);
  for (let s = lastSlot - slots; s <= lastSlot; s++) {
    if (hash01(s) > 0.55) continue;
    const litAt = s * SLOT_MS + Math.floor(hash01(s + 0.5) * SLOT_MS);
    if (litAt > now || now - litAt >= BURN_MS) continue;
    const age = (now - litAt) / BURN_MS;
    out.push({
      id: `s${s}`,
      intent: INTENTIONS[Math.floor(hash01(s * 3.1) * INTENTIONS.length)],
      litAt,
      mine: false,
      // Older candles have had more people stop by.
      prayers: Math.floor(hash01(s * 7.7) * 6 + age * 14),
    });
  }
  return out;
}

async function readMine(): Promise<Stored[]> {
  try {
    const raw = await AsyncStorage.getItem(MINE_KEY);
    // Only candles that are whole: an id, one of the intentions, when it was lit, and a count.
    return savedList<Stored>(parseSaved(raw), c => typeof c.id === 'string' && (INTENTIONS as readonly unknown[]).includes(c.intent) && typeof c.litAt === 'number' && Number.isFinite(c.litAt) && typeof c.prayers === 'number' && (c.note === undefined || typeof c.note === 'string'));
  } catch {
    return [];
  }
}

async function readPrayed(): Promise<Record<string, true>> {
  try {
    const raw = await AsyncStorage.getItem(PRAYED_KEY);
    return savedMarks(parseSaved(raw));
  } catch {
    return {};
  }
}

export const localCandles: CandleService = {
  async list(now) {
    const [mine, prayed] = await Promise.all([readMine(), readPrayed()]);
    const live = mine.filter(c => now - c.litAt < BURN_MS);
    if (live.length !== mine.length) await AsyncStorage.setItem(MINE_KEY, JSON.stringify(live));
    const others = standInCandles(now).map(c => ({ ...c, prayers: c.prayers + (prayed[c.id] ? 1 : 0), prayedByMe: !!prayed[c.id] }));
    return [
      ...live.map(c => ({ ...c, mine: true, prayedByMe: !!prayed[c.id] })),
      ...others,
    ];
  },
  async light(intent, note, now) {
    const mine = (await readMine()).filter(c => now - c.litAt < BURN_MS);
    const stored: Stored = { id: `m${now}`, intent, litAt: now, note: note?.trim() || undefined, prayers: 0 };
    await AsyncStorage.setItem(MINE_KEY, JSON.stringify([stored, ...mine].slice(0, MAX_MINE)));
    return { ...stored, mine: true, prayedByMe: false };
  },
  async prayAt(id) {
    const prayed = await readPrayed();
    prayed[id] = true;
    await AsyncStorage.setItem(PRAYED_KEY, JSON.stringify(prayed));
    const mine = await readMine();
    const own = mine.find(c => c.id === id);
    if (own) {
      own.prayers += 1;
      await AsyncStorage.setItem(MINE_KEY, JSON.stringify(mine));
    }
  },
};

/* ------------------------------ the candle of the day ------------------------------ */

const DAYS_KEY = 'saint.labs.candles.days';

/**
 * The days whose candles you lit, kept on this phone and never taken away. Only the days are kept: what each day's
 * candle looks like is worked out from the day (src/experiments/candles/daily.ts).
 */
export const dayCandles = {
  async list(): Promise<string[]> {
    try {
      return readDays(parseSaved(await AsyncStorage.getItem(DAYS_KEY)));
    } catch {
      return [];
    }
  },
  /** Lights the candle of `day` ('YYYY-MM-DD') and hands back every day you have. */
  async light(day: string): Promise<string[]> {
    const next = addDay(await dayCandles.list(), day);
    await AsyncStorage.setItem(DAYS_KEY, JSON.stringify(next));
    return next;
  },
};

export function timeAgo(ms: number): string {
  const m = Math.floor(ms / 60000);
  if (m < 1) return 'just now';
  if (m < 60) return `${m} min ago`;
  const h = Math.floor(m / 60);
  return h === 1 ? 'an hour ago' : `${h} hours ago`;
}

export function timeLeft(ms: number): string {
  const h = Math.ceil(ms / 3600000);
  return h <= 1 ? 'under an hour left' : `${h} hours left`;
}
