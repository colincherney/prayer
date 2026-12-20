// Asking for an App Store review, the way Apple wants it done: its own "Enjoying Saint Central?" box, shown inside
// the app after a good moment. Nothing has to be set up in App Store Connect for this.
// The rule for when is in reviewRules.ts. Call happyMoment() where someone has just finished something good.
//
// What to know when testing: the box cannot be seen in TestFlight (Apple never shows it there) or in Expo Go
// (there Apple's box would be about Expo Go, not this app, so it is not asked for). It shows in the App Store build,
// where Apple decides, at most three times a year for one person, and every time in a build run from Xcode.

import AsyncStorage from '@react-native-async-storage/async-storage';
import { isRunningInExpoGo, requireOptionalNativeModule } from 'expo';
import Constants from 'expo-constants';
import { Linking } from 'react-native';

import { REVIEW_URL } from './appLinks';
import { afterAsking, afterMoment, readReviewState, shouldAsk } from './reviewRules';

const KEY = 'saint.review';
/** Long enough for the screen's own "well done" to be seen first. */
const WAIT_MS = 1600;

let busy = false;

/**
 * Someone has just finished something good. Counts it, and when the time is right asks Apple (or Google) to show
 * its review box. Never throws, never blocks: the screen carries on whatever happens here.
 */
export function happyMoment(): void {
  if (busy) return;
  busy = true;
  (async () => {
    const now = Date.now();
    const version = Constants.expoConfig?.version ?? '';
    const saved = await AsyncStorage.getItem(KEY);
    let parsed: unknown = null;
    try {
      parsed = saved ? JSON.parse(saved) : null;
    } catch {
      parsed = null;
    }
    const state = afterMoment(readReviewState(parsed), now);
    await AsyncStorage.setItem(KEY, JSON.stringify(state));
    if (!shouldAsk(state, now, version)) return;
    // In Expo Go the review would be of Expo Go itself.
    if (isRunningInExpoGo()) return;
    await new Promise(resolve => setTimeout(resolve, WAIT_MS));
    // A build made before this was added has no such part. Checked first, because loading a package whose native
    // half is missing is reported as a fatal error even from inside try/catch.
    if (!requireOptionalNativeModule('ExpoStoreReview')) return;
    const StoreReview = await import('expo-store-review');
    if (!(await StoreReview.isAvailableAsync())) return;
    await StoreReview.requestReview();
    await AsyncStorage.setItem(KEY, JSON.stringify(afterAsking(state, now, version)));
  })()
    .catch(() => {})
    .finally(() => {
      busy = false;
    });
}

/** The button in settings: opens the App Store on the page for writing a review. */
export function openReviewPage(): void {
  Linking.openURL(REVIEW_URL).catch(() => {});
}
