// Age band, Terms acceptance and consumer-health-data consent.
//
// - Saint Central is 18+ (since 2026-12-08; it was 13+ before). About twenty states now regulate apps where minors
//   post to and hear from strangers, each differently; adults only keeps the app out of all of them.
// - COPPA (federal): asking neutrally (month and year, no hint of the cut-off) and locking the answer on this phone
//   keeps us from collecting from children under 13. A child's guest data is deleted; a 13 to 17 year old is only
//   turned away.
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
export const TERMS_VERSION = '2026-12-08';
/** Bump when the Consumer Health Data Privacy Policy changes materially. */
export const HEALTH_CONSENT_VERSION = '2026-12-04';

export const MINIMUM_AGE = 18;
/** Under this, federal law (COPPA) also forbids keeping anything: what a guest saved is deleted. */
export const CHILD_AGE = 13;

/** '13_17' is only found in records from when the app was 13+; nobody is given it now, and it no longer lets anyone in. */
export type AgeBand = '13_17' | '18_plus';
export type AgeSource = 'self' | 'apple' | 'google';

export type LegalRecord = {
  /** Set when the person said (or the OS reported) they're under 18. Nothing else is allowed after that. */
  underMinimum?: true;
  /** Also under 13: what they saved as a guest is deleted. */
  child?: true;
  ageBand?: AgeBand;
  ageSource?: AgeSource;
  termsVersion?: string;
  healthVersion?: string;
  acceptedAt?: string;
  /** Accounts this acceptance has been saved to on the server. */
  syncedUsers?: string[];
  /** When the phone was asked too, for somebody who had answered for themselves (recheckOsAge). */
  osAskedAt?: string;
  /** The last big change to the app that Apple told them about (tellBigChange). */
  changeSeen?: string;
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
  return !record.underMinimum && record.ageBand === '18_plus' && record.termsVersion === TERMS_VERSION
    && record.healthVersion === HEALTH_CONSENT_VERSION;
}

export function markUnderMinimum(child: boolean) {
  save(child ? { underMinimum: true, child: true } : { underMinimum: true });
}

export function acceptLegal(ageBand: AgeBand, ageSource: AgeSource) {
  const before = current();
  save({
    // somebody new has never known the app without it
    changeSeen: before.acceptedAt ? before.changeSeen : BIG_CHANGE.id,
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

export type OsAgeResult = { band: '18_plus' | 'under'; child?: boolean; source: AgeSource } | null;

/** Whether the phone has been asked since the app was opened, so that nobody sees Apple's sheet twice in a row. */
let askedOs = false;

/** The phone's own age feature. Null where it can't answer: the web, iOS before 26, Expo Go, an older build. */
function ageRangeModule(): typeof import('expo-age-range') | null {
  if (Platform.OS === 'web') return null;
  if (Platform.OS === 'ios' && parseInt(String(Platform.Version), 10) < 26) return null;
  // Expo Go can't answer: it isn't this app, so it has neither the age-range entitlement nor a Play listing.
  if (isRunningInExpoGo()) return null;
  // An older build without the native module. Checked here because requiring a package whose native half is missing
  // is reported as a fatal error (a red screen in development, a crash in a release) even from inside try/catch.
  if (!requireOptionalNativeModule('ExpoAgeRange')) return null;
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    return require('expo-age-range');
  } catch {
    return null;
  }
}

/**
 * Asks the OS for the person's age range. Null when there's no usable signal (older iOS, declined, Expo Go, web),
 * and the app falls back to asking. On iOS before 26, Apple's framework answers "18+" for everyone, so we don't ask.
 *
 * The OS may show its own sheet and wait on the person, so this can take as long as they do, and nothing promises it
 * answers at all. Whoever calls it mustn't keep the person waiting on it (see GateFlow in LegalGate).
 */
export async function requestOsAgeRange(): Promise<OsAgeResult> {
  const AgeRange = ageRangeModule();
  if (!AgeRange) return null;
  askedOs = true;
  try {
    if (Platform.OS === 'android') {
      const status = await AgeRange.requestAgeSignalsAccessAsync();
      if (status !== 'SHARED') return null;
    }
    const result = await AgeRange.requestAgeRangeAsync({ threshold1: CHILD_AGE, threshold2: MINIMUM_AGE });
    const source: AgeSource = Platform.OS === 'android' ? 'google' : 'apple';
    const { lowerBound, upperBound } = result;
    // Under 18 counts however it comes: Apple says who declared an age only "when available", and California's law takes
    // a range we were given as something we know, whether we use it or not (Civ. Code 1798.501(d)(2)(A)).
    if (upperBound != null && upperBound < MINIMUM_AGE) return { band: 'under', child: upperBound < CHILD_AGE, source };
    // "18 or over" with nobody behind it is not taken for an answer: the person is asked.
    if (Platform.OS === 'ios' && !result.ageRangeDeclaration) return null;
    if (lowerBound != null && lowerBound >= MINIMUM_AGE) return { band: '18_plus', source };
    return null;
  } catch {
    return null;
  }
}

/**
 * Asks the phone for somebody who is in already on their own word: once, the first time the app opens where an age law
 * applies to them. California wants everyone who had the app before 2027 asked by July 1, 2027 (Civ. Code 1798.502(b)).
 * Only on iPhone, and only when Apple says such a law applies, so nobody else is shown anything. Under 18 closes the app,
 * as it does at the first opening. Any other answer changes nothing.
 */
export async function recheckOsAge() {
  const record = current();
  if (Platform.OS !== 'ios' || askedOs || !isAccepted(record) || record.ageSource !== 'self' || record.osAskedAt) return;
  const AgeRange = ageRangeModule();
  if (!AgeRange || (await AgeRange.isEligibleForAgeFeaturesAsync()) !== true) return;
  const result = await requestOsAgeRange();
  if (result?.band === 'under') markUnderMinimum(!!result.child);
  else save({ ...current(), osAskedAt: new Date().toISOString() });
}

/**
 * A big change to the app. Where a law says that people have to be told of one (Texas was the first), Apple shows a notice
 * of its own with these words, once. Change the id and the words for a release that changes what the app does or what it
 * collects, and leave both alone for an ordinary one.
 */
export const BIG_CHANGE = {
  id: '2027-01-games',
  words: 'Saint Central now has small Bible games, and rooms where you can play with friends. No names are shown in a room, and nobody can type there.',
};
export async function tellBigChange() {
  if (Platform.OS !== 'ios' || !isAccepted(current()) || current().changeSeen === BIG_CHANGE.id) return;
  const AgeRange = ageRangeModule();
  const needed = AgeRange && (await AgeRange.getRequiredRegulatoryFeaturesAsync());
  if (!AgeRange || !needed?.includes('significantAppChangeRequiresAdultNotification')) return;
  await AgeRange.showSignificantUpdateAcknowledgmentAsync(BIG_CHANGE.words);
  save({ ...current(), changeSeen: BIG_CHANGE.id });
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
