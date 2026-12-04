// Reporting and hiding other people's content. Everything goes through the report_content() RPC, which checks that you
// can actually see the content and works out its author on the server, so no one's identity ever reaches the phone.
// (supabase/migrations/20261204_legal_compliance.sql)

import { supabase } from '@/lib/supabase';

export type ReportType = 'prayer' | 'note' | 'pair_intent' | 'group';
export type ReportReason = 'harassment' | 'hate' | 'sexual' | 'self_harm' | 'spam' | 'other';
export type ReportTarget = { type: ReportType; id: string };

export const REPORT_REASONS: { key: ReportReason; label: string }[] = [
  { key: 'harassment', label: 'Bullying or harassment' },
  { key: 'hate', label: 'Hate or discrimination' },
  { key: 'sexual', label: 'Sexual content' },
  { key: 'self_harm', label: 'Someone may be in danger' },
  { key: 'spam', label: 'Spam or a scam' },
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
  return error ? readable(error.message) : null;
}

export async function hiddenAuthorCount(): Promise<number> {
  const { data, error } = await supabase.rpc('hidden_author_count');
  return error || typeof data !== 'number' ? 0 : data;
}

export async function unhideAllAuthors(): Promise<boolean> {
  const { error } = await supabase.rpc('unhide_all_authors');
  return !error;
}
