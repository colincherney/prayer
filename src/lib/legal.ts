// Age band, Terms acceptance and consumer-health-data consent.
//
// - COPPA (federal): Saint Central is 13+. Asking neutrally (month and year, no hint of the cut-off) and locking the
//   answer on this phone keeps us from collecting from children under 13.
// - Age signals (CA AB 1043 from 2027-01-01; Utah, Texas and Louisiana app-store laws): on launch we ask the OS for
//   the person's age range (Apple's Declared Age Range, Google Play Age Signals) and use it when it's available.
// - Washington's My Health My Data Act and Nevada SB 370: prayers often mention health, so we get separate, explicit
//   consent to process consumer health data before anything is shared.
//
// The record lives on the phone first (so it works before sign-in) and is copied to public.user_legal for each account
// that signs in on it, with server timestamps, as proof of consent.

import { isRunningInExpoGo, requireOptionalNativeModule } from 'expo';
import { Platform } from 'react-native';
import { useSyncExternalStore } from 'react';

import { LOCAL_KEYS, readLocal, writeLocal } from '@/lib/localCache';
import { supabase } from '@/lib/supabase';

/** Bump when the Terms or Privacy Policy change materially, so everyone accepts the new version. */
export const TERMS_VERSION = '2026-12-04';
/** Bump when the Consumer Health Data Privacy Policy changes materially. */
export const HEALTH_CONSENT_VERSION = '2026-12-04';

export const MINIMUM_AGE = 13;

export type AgeBand = '13_17' | '18_plus';
export type AgeSource = 'self' | 'apple' | 'google';

export type LegalRecord = {
  /** Set when the person said (or the OS reported) they're under 13. Nothing else is allowed after that. */
  underMinimum?: true;
  ageBand?: AgeBand;
  ageSource?: AgeSource;
  termsVersion?: string;
  healthVersion?: string;
  acceptedAt?: string;
  /** Accounts this acceptance has been saved to on the server. */
  syncedUsers?: string[];
};

const listeners = new Set<() => void>();
const read = (): LegalRecord => readLocal<LegalRecord>(LOCAL_KEYS.legal) ?? {};
// Read lazily: this module loads before the local cache is preloaded, and the first screen renders after it.
let snapshot: LegalRecord | null = null;
const current = () => (snapshot ??= read());

function save(next: LegalRecord) {
  snapshot = next;
  writeLocal(LOCAL_KEYS.legal, next).catch(() => {});
  listeners.forEach(listener => listener());
}

export function useLegalRecord(): LegalRecord {
  return useSyncExternalStore(
    listener => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    current,
  );
}

export function isAccepted(record: LegalRecord): boolean {
  return !record.underMinimum && !!record.ageBand && record.termsVersion === TERMS_VERSION
    && record.healthVersion === HEALTH_CONSENT_VERSION;
}

export function markUnderMinimum() {
  save({ underMinimum: true });
}

export function acceptLegal(ageBand: AgeBand, ageSource: AgeSource) {
  save({
    ageBand,
    ageSource,
    termsVersion: TERMS_VERSION,
    healthVersion: HEALTH_CONSENT_VERSION,
    acceptedAt: new Date().toISOString(),
    syncedUsers: [],
  });
}

/**
 * The youngest and oldest someone born in that month and year can be today (the day of the month isn't asked).
 * Blocking uses the oldest, so no 13-year-old is locked out in their birthday month; "adult" uses the youngest.
 */
export function ageRangeFromMonthYear(month: number, year: number, now = new Date()): { min: number; max: number } {
  const thisMonth = now.getMonth() + 1;
  const full = now.getFullYear() - year;
  const max = month > thisMonth ? full - 1 : full;
  const min = month >= thisMonth ? full - 1 : full;
  return { min, max };
}

export type OsAgeResult = { band: AgeBand | 'under'; source: AgeSource } | null;

/**
 * Asks the OS for the person's age range. Null when there's no usable signal (older iOS, declined, Expo Go, web),
 * and the app falls back to asking. On iOS before 26, Apple's framework answers "18+" for everyone, so we don't ask.
 *
 * The OS may show its own sheet and wait on the person, so this can take as long as they do, and nothing promises it
 * answers at all. Whoever calls it mustn't keep the person waiting on it (see GateFlow in LegalGate).
 */
export async function requestOsAgeRange(): Promise<OsAgeResult> {
  if (Platform.OS === 'web') return null;
  if (Platform.OS === 'ios' && parseInt(String(Platform.Version), 10) < 26) return null;
  // Expo Go can't answer: it isn't this app, so it has neither the age-range entitlement nor a Play listing.
  if (isRunningInExpoGo()) return null;
  // An older build without the native module. Checked here because requiring a package whose native half is missing
  // is reported as a fatal error (a red screen in development, a crash in a release) even from inside try/catch.
  if (!requireOptionalNativeModule('ExpoAgeRange')) return null;
  let AgeRange: typeof import('expo-age-range') | null = null;
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    AgeRange = require('expo-age-range');
  } catch {
    return null;
  }
  if (!AgeRange) return null;
  try {
    if (Platform.OS === 'android') {
      const status = await AgeRange.requestAgeSignalsAccessAsync();
      if (status !== 'SHARED') return null;
    }
    const result = await AgeRange.requestAgeRangeAsync({ threshold1: MINIMUM_AGE, threshold2: 18 });
    const source: AgeSource = Platform.OS === 'android' ? 'google' : 'apple';
    if (Platform.OS === 'ios' && !result.ageRangeDeclaration) return null;
    const { lowerBound, upperBound } = result;
    if (upperBound != null && upperBound < MINIMUM_AGE) return { band: 'under', source };
    if (lowerBound != null && lowerBound >= 18) return { band: '18_plus', source };
    if (lowerBound != null && lowerBound >= MINIMUM_AGE) return { band: '13_17', source };
    return null;
  } catch {
    return null;
  }
}

/** Saves this phone's acceptance to the signed-in account once. Quietly retries on a later launch if it fails. */
export async function syncLegalAcceptance(userId: string) {
  const record = current();
  if (!isAccepted(record) || record.syncedUsers?.includes(userId)) return;
  const { error } = await supabase.rpc('record_legal_acceptance', {
    p_age_band: record.ageBand,
    p_age_source: record.ageSource,
    p_terms_version: record.termsVersion,
    p_health_version: record.healthVersion,
  });
  if (error) return;
  const latest = current();
  save({ ...latest, syncedUsers: [...(latest.syncedUsers ?? []), userId] });
}
