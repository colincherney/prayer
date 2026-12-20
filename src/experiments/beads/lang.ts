// Which language Prayer sets opens in the first time: Spanish on a phone set to Spanish, English on any other.
// After that the language chosen on the voice sheet is the one remembered (LANG_KEY in voices.ts).
//
// The phone is asked with what React Native already has, so nothing new is built into the app for it. Each way of
// asking can fail or be missing (the web has none of the first two), and then the next is tried; English if none
// answers.

import { I18nManager, Platform, Settings } from 'react-native';

import { isSpanishTag } from './spanish';
import type { Lang } from './voices';

/** The phone's first language as a tag like "es-MX" or "en_US"; '' when it cannot be read. */
function phoneTag(): string {
  try {
    if (Platform.OS === 'ios') {
      // the languages in the order the person has put them in Settings, the first being the one the phone speaks
      const list: unknown = Settings.get('AppleLanguages');
      if (Array.isArray(list) && typeof list[0] === 'string') return list[0];
    }
  } catch {}
  try {
    if (Platform.OS === 'android') {
      const tag: unknown = (I18nManager.getConstants() as { localeIdentifier?: unknown }).localeIdentifier;
      if (typeof tag === 'string' && tag) return tag;
    }
  } catch {}
  try {
    return Intl.DateTimeFormat().resolvedOptions().locale || '';
  } catch {}
  return '';
}

export const phoneLang = (): Lang => (isSpanishTag(phoneTag()) ? 'es' : 'en');
