// Reporting a prayer or encouragement note. The report goes to the server for review; on this phone the item is
// hidden from the person who reported it right away, and stays hidden.

import { useCallback, useState } from 'react';

import { LOCAL_KEYS, readLocal, writeLocal } from './localCache';
import { supabase } from './supabase';

export type ReportableKind = 'prayer' | 'note';
export type ReportReason = 'harassment' | 'hate' | 'sexual' | 'self_harm' | 'spam' | 'other';

export const REPORT_REASONS: { reason: ReportReason; label: string }[] = [
  { reason: 'harassment', label: 'Bullying or harassment' },
  { reason: 'hate', label: 'Hateful or abusive' },
  { reason: 'sexual', label: 'Sexual content' },
  { reason: 'self_harm', label: 'Someone may be in danger' },
  { reason: 'spam', label: 'Spam or a scam' },
  { reason: 'other', label: 'Something else' },
];

const MAX_HIDDEN = 500;
const keyFor = (kind: ReportableKind, id: string) => `${kind}:${id}`;

function readHidden(): string[] {
  const saved = readLocal<string[]>(LOCAL_KEYS.reportedContent);
  return Array.isArray(saved) ? saved : [];
}

/** True when this person reported the item on this phone. */
export function isHidden(kind: ReportableKind, id: string): boolean {
  return readHidden().includes(keyFor(kind, id));
}

function hide(kind: ReportableKind, id: string) {
  const key = keyFor(kind, id);
  const next = [key, ...readHidden().filter(k => k !== key)].slice(0, MAX_HIDDEN);
  writeLocal(LOCAL_KEYS.reportedContent, next).catch(() => {});
}

/** Sends the report. The item is hidden locally even when offline, so it never has to be seen again. */
export async function reportContent(kind: ReportableKind, id: string, reason: ReportReason): Promise<{ error: string | null }> {
  hide(kind, id);
  const { error } = await supabase.rpc('report_content', { p_type: kind, p_id: id, p_reason: reason });
  if (error) {
    console.warn('report failed', error.code ?? 'unknown');
    return { error: 'Your report couldn’t be sent. It’s hidden for you; please try again later.' };
  }
  return { error: null };
}

/** What this person has reported, for filtering a list; call refresh() after a new report. */
export function useHiddenContent() {
  const [keys, setKeys] = useState(() => new Set(readHidden()));
  const refresh = useCallback(() => setKeys(new Set(readHidden())), []);
  const hidden = (kind: ReportableKind, id: string) => keys.has(keyFor(kind, id));
  return { hidden, refresh };
}
