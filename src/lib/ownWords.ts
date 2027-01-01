// What somebody wrote that is kept on this phone and nowhere else: the gratitude jar, what they said back to God in Slow
// reading, the words on their candles. The app tells them that no one else ever sees it, and a phone can be shared. So it goes
// with the account: when they sign out it is put aside under their own id, and when they sign in here again it is back where
// it was. Nobody else who signs in on this phone is shown any of it. (A guest's is deleted: nobody can come back as a guest.)
//
// The screens know nothing of this. They go on reading and writing under the same names.

import AsyncStorage from '@react-native-async-storage/async-storage';

import { clearLocal, LOCAL_KEYS, readLocal } from './localCache';

/** Where the screens keep them: labs/jar.tsx, experiments/reading/lectio.ts and experiments/candles/service.ts (a test holds them together). */
export const OWN_WORDS: readonly string[] = ['saint.labs.jar', 'saint.labs.reading', 'saint.labs.candles.mine'];
/** Whose words lie under those names now. Empty: nobody's. */
const OWNER = 'words.owner';
const ASIDE = 'words.aside.';
const aside = (who: string, key: string) => `${ASIDE}${who}.${key}`;

/** Whether this is something that another account has put aside here: it is not for `who` to delete. */
export const isOthersWords = (key: string, who: string | undefined): boolean => key.startsWith(ASIDE) && !(who && key.startsWith(aside(who, '')));

// One thing at a time, and never an error: signing in and out must go on, whatever becomes of this.
let queue: Promise<void> = Promise.resolve();
const next = (job: () => Promise<void>): Promise<void> => (queue = queue.then(job).catch(error => console.warn('Words could not be put aside', error)));

/** Copies what lies open to where it is kept for `who`. Nothing is taken away before that has worked. */
async function putAside(who: string) {
  const open = (await AsyncStorage.multiGet([...OWN_WORDS])).filter((row): row is [string, string] => row[1] !== null);
  if (open.length) await AsyncStorage.multiSet(open.map(([key, words]) => [aside(who, key), words]));
}

/** Call when somebody is signed in. Their own words come out, and those of whoever was here before them are put aside. */
export function bringOutWords(who: string): Promise<void> {
  return next(async () => {
    const owner = await AsyncStorage.getItem(OWNER);
    if (owner === who) return;
    // (on a phone from before there was this file: the account whose things are on it, or else whoever is signed in now)
    const was = owner ?? readLocal<string>(LOCAL_KEYS.cloudOwner) ?? who;
    if (was !== who) {
      if (was) await putAside(was);
      await AsyncStorage.multiRemove([...OWN_WORDS]);
      const own = await AsyncStorage.multiGet(OWN_WORDS.map(key => aside(who, key)));
      const back = own.flatMap(([, words], i): [string, string][] => (words === null ? [] : [[OWN_WORDS[i], words]]));
      if (back.length) await AsyncStorage.multiSet(back);
    }
    await AsyncStorage.setItem(OWNER, who);
  });
}

/** Call just before signing out. `forGood`: nobody can come back as this account, so there is nobody to keep them for. */
export function putWordsAway(who: string, forGood: boolean): Promise<void> {
  return next(async () => {
    if (!forGood) await putAside(who);
    await AsyncStorage.multiRemove([...OWN_WORDS, ...(forGood ? OWN_WORDS.map(key => aside(who, key)) : [])]);
    await AsyncStorage.setItem(OWNER, '');
  });
}

/** The prayers of their circles, saved so that a page opens at once. They come back from the server with the next sign-in. */
export async function forgetCircles(): Promise<void> {
  await Promise.all([clearLocal(LOCAL_KEYS.groupsList), clearLocal(LOCAL_KEYS.groupPages)]).catch(() => {});
}
