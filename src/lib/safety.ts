// Reporting and hiding other people's content. Everything goes through the report_content() RPC, which checks that you
// can actually see the content and works out its author on the server, so no one's identity ever reaches the phone.
// (supabase/migrations/20261204_legal_compliance.sql)

import { LOCAL_KEYS, readLocal, writeLocal } from '@/lib/localCache';
import { supabase } from '@/lib/supabase';

export type ReportType = 'prayer' | 'note' | 'pair_intent' | 'group';
// 'copyright' needs supabase/migrations/20261211_report_reason_copyright.sql applied first: until then the server answers bad_reason.
export type ReportReason = 'harassment' | 'hate' | 'sexual' | 'self_harm' | 'spam' | 'copyright' | 'other';
export type ReportTarget = { type: ReportType; id: string };

function readHiddenReports(): string[] {
  const saved = readLocal<string[]>(LOCAL_KEYS.reportedContent);
  return Array.isArray(saved) ? saved : [];
}

export function isReportedContentHidden(type: ReportType, id: string): boolean {
  return readHiddenReports().includes(`${type}:${id}`);
}

export const REPORT_REASONS: { key: ReportReason; label: string }[] = [
  { key: 'harassment', label: 'Bullying or harassment' },
  { key: 'hate', label: 'Hate or discrimination' },
  { key: 'sexual', label: 'Sexual content' },
  { key: 'self_harm', label: 'Someone may be in danger' },
  { key: 'spam', label: 'Spam or a scam' },
  { key: 'copyright', label: 'Uses my work without permission (copyright)' },
  { key: 'other', label: 'Names someone, or something else' },
];

function readable(message: string | undefined): string {
  if (!message) return 'Couldn’t send that. Please try again.';
  if (message.includes('own_content')) return 'That one is yours.';
  if (message.includes('too_many_reports')) return 'You’ve sent a lot of reports today. Thank you. Please try again tomorrow.';
  if (message.includes('not_found')) return 'That’s no longer here.';
  if (message.includes('not_signed_in')) return 'Please sign in first.';
  return 'Couldn’t send that. Please try again.';
}

/** Report content, hide its author, or both. Resolves with an error message, or null when it worked. */
export async function reportContent(
  target: ReportTarget,
  reason: ReportReason | null,
  hideAuthor: boolean,
): Promise<string | null> {
  const { error } = await supabase.rpc('report_content', {
    p_type: target.type,
    p_id: target.id,
    p_reason: reason,
    p_hide_author: hideAuthor,
  });
  if (error) return readable(error.message);

  // Keep the existing on-device report history. Hiding only the author is reversible on the server.
  if (reason && (target.type === 'prayer' || target.type === 'note')) {
    const key = `${target.type}:${target.id}`;
    const next = [key, ...readHiddenReports().filter(item => item !== key)].slice(0, 500);
    writeLocal(LOCAL_KEYS.reportedContent, next).catch(() => {});
  }
  return null;
}

export async function hiddenAuthorCount(): Promise<number> {
  const { data, error } = await supabase.rpc('hidden_author_count');
  return error || typeof data !== 'number' ? 0 : data;
}

export async function unhideAllAuthors(): Promise<boolean> {
  const { error } = await supabase.rpc('unhide_all_authors');
  return !error;
}
