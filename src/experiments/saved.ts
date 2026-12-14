// Reading back what a Labs screen saved on the phone. What is there may not be what today's code writes: an earlier
// build of the same experiment may have saved another shape, or a write may have been cut short. Nothing here
// throws, and each reader hands back only the shape asked for, dropping the rest.
// No imports: the tests load this file on its own.

/** The saved text as a value, or null when there is nothing there or it is not JSON. */
export function parseSaved(raw: string | null | undefined): unknown {
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export const isRecord = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);

/** A day written 'YYYY-MM-DD'. */
export const isDay = (v: unknown): v is string => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(new Date(`${v}T12:00:00`).getTime());

/** A list of strings; anything else in it is dropped. */
export const savedStrings = (v: unknown): string[] => (Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : []);

/** A list of days ('YYYY-MM-DD'); anything else in it is dropped. */
export const savedDays = (v: unknown): string[] => (Array.isArray(v) ? v.filter(isDay) : []);

/** A list of numbers; anything else in it is dropped. */
export const savedNumbers = (v: unknown): number[] => (Array.isArray(v) ? v.filter((x): x is number => typeof x === 'number' && Number.isFinite(x)) : []);

/** A list of records that pass `ok`; anything else in it is dropped. */
export function savedList<T>(v: unknown, ok: (x: Record<string, unknown>) => boolean): T[] {
  return Array.isArray(v) ? (v.filter(x => isRecord(x) && ok(x)) as T[]) : [];
}

/** name -> number; entries that are not numbers are dropped. */
export function savedCounts(v: unknown): Record<string, number> {
  const out: Record<string, number> = {};
  if (isRecord(v)) for (const [k, n] of Object.entries(v)) if (typeof n === 'number' && Number.isFinite(n)) out[k] = n;
  return out;
}

/** name -> true, for "this one is done" marks. */
export function savedMarks(v: unknown): Record<string, true> {
  const out: Record<string, true> = {};
  if (isRecord(v)) for (const [k, on] of Object.entries(v)) if (on === true) out[k] = true;
  return out;
}

/** name -> a line of text; entries that are not text are dropped. */
export function savedTexts(v: unknown): Record<string, string> {
  const out: Record<string, string> = {};
  if (isRecord(v)) for (const [k, text] of Object.entries(v)) if (typeof text === 'string') out[k] = text;
  return out;
}

/** name -> true or false, for switches. */
export function savedSwitches(v: unknown): Record<string, boolean> {
  const out: Record<string, boolean> = {};
  if (isRecord(v)) for (const [k, on] of Object.entries(v)) if (typeof on === 'boolean') out[k] = on;
  return out;
}
