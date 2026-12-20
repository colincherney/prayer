// When the app may ask for an App Store review. Only the rule, so the tests can load this file on its own.
//
// Apple shows its "Enjoying Saint Central?" box at most three times a year for one person whatever the app asks,
// and wants it asked only after someone has had a good time with the app, never from a button and never in the
// middle of something. So: count the good moments (a prayer said for someone, the day's quests done, a prayer set
// finished, a verse learned), and ask from the second good moment on, from the day after the first one, and then
// again a month later. Asking more often than Apple will show costs nothing: Apple quietly ignores the extra asks.
// (Until 19 Dec 2026 it waited for three moments over three days, asked once a version and left four months
// between; the owner asked for it to come up more often.)
// No imports.

export type ReviewState = {
  /** When the first good moment was, in milliseconds. 0 before there has been one. */
  first: number;
  /** How many good moments there have been. */
  moments: number;
  /** When the app last asked, or 0. */
  asked: number;
  /** The app version it last asked in. */
  version: string;
};

export const NO_REVIEW_STATE: ReviewState = { first: 0, moments: 0, asked: 0, version: '' };

const DAY = 86400000;
/** Good moments before the first ask. */
export const MOMENTS_NEEDED = 2;
/** Days from the first good moment before the first ask: not in someone's very first sitting. */
export const DAYS_NEEDED = 1;
/** Days between one ask and the next. Apple shows its box three times a year at most, however often it is asked. */
export const DAYS_BETWEEN = 30;

/** A saved state read back safely. Anything unexpected is a fresh start. */
export function readReviewState(raw: unknown): ReviewState {
  if (!raw || typeof raw !== 'object') return NO_REVIEW_STATE;
  const r = raw as Record<string, unknown>;
  const num = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) && v >= 0 ? v : 0);
  return { first: num(r.first), moments: Math.floor(num(r.moments)), asked: num(r.asked), version: typeof r.version === 'string' ? r.version : '' };
}

/** The state after one more good moment. */
export function afterMoment(state: ReviewState, now: number): ReviewState {
  return { ...state, first: state.first || now, moments: state.moments + 1 };
}

/** Whether this is the time to ask. */
export function shouldAsk(state: ReviewState, now: number, _version?: string): boolean {
  if (state.moments < MOMENTS_NEEDED) return false;
  if (!state.first || now - state.first < DAYS_NEEDED * DAY) return false;
  if (state.asked && now - state.asked < DAYS_BETWEEN * DAY) return false;
  return true;
}

/** The state after asking. */
export function afterAsking(state: ReviewState, now: number, version: string): ReviewState {
  return { ...state, asked: now, version };
}
