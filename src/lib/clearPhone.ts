// What "Delete account" does on the phone itself. (The server's half is supabase/functions/delete-account.)
//
// A lot is kept on the phone and nowhere else: the gratitude jar, what you said back to God in Slow reading, the words on
// your candles, the games, and copies of the prayers in your circles. The server cannot delete any of that, and whoever
// opens the app here next would find it.

import AsyncStorage from '@react-native-async-storage/async-storage';

import { forgetAll } from './forget';
import { clearLocal, LOCAL_KEYS } from './localCache';
import { isOthersWords } from './ownWords';

const STAYS: readonly string[] = [
  LOCAL_KEYS.legal, // the answer to the age question: a phone that was turned away stays turned away
  LOCAL_KEYS.cloudOwner, // whose things these were: the next account sees from it that it has to start afresh (cloudProgress.ts)
  // how the app looks and sounds on this phone
  LOCAL_KEYS.appDisplay,
  LOCAL_KEYS.bibleVersion,
  'saint.theme',
  'saint.prayerRoom',
  'saint.appearanceMode',
  'saint.haptics',
  'saint.sound.effects',
  'saint.sound.music',
  'saint.sound.quiet',
];
const goes = (key: string): boolean => !STAYS.includes(key);

/**
 * Call once the account is deleted and signed out. `who`: whose it was. What somebody else who uses this phone has put aside
 * here is not theirs to delete (ownWords.ts). Never throws: the account is gone either way.
 */
export async function clearThisPhone(who: string | undefined): Promise<void> {
  try {
    // these are in memory too
    await Promise.all(Object.values(LOCAL_KEYS).filter(goes).map(key => clearLocal(key)));
    const rest = (await AsyncStorage.getAllKeys()).filter(key => goes(key) && !isOthersWords(key, who));
    if (rest.length) await AsyncStorage.multiRemove(rest);
    forgetAll(); // what the games hold in memory
  } catch (error) {
    console.warn('This phone could not be cleared', error);
  }
}
