import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';
import { AppState, Platform } from 'react-native';
import 'react-native-url-polyfill/auto';

import { noteRequests } from './freshness';
import { calm, LINE } from './line';

const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error(
    'Missing EXPO_PUBLIC_SUPABASE_URL or EXPO_PUBLIC_SUPABASE_ANON_KEY in .env',
  );
}

/** How long signing out waits for the server. On a bad connection a request can hang for a minute. */
const SIGN_OUT_MS = 6000;
const send: typeof fetch = (input, init) => {
  if (!String(input).includes('/auth/v1/logout')) return fetch(input, init);
  const stop = new AbortController();
  const late = setTimeout(() => stop.abort(), SIGN_OUT_MS);
  return fetch(input, { ...init, signal: stop.signal }).finally(() => clearTimeout(late));
};

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    // Supabase's default storage supports both the browser and Expo's static web renderer.
    storage: Platform.OS === 'web' ? undefined : AsyncStorage,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
  global: { fetch: noteRequests(send) },
  // (the library makes its sockets with `new`, which takes what the function gives back)
  realtime: { ...LINE, transport: calm((url, protocols) => new WebSocket(url, protocols)) as unknown as typeof WebSocket },
});

/**
 * Takes the login off this phone without the server. For when it cannot be reached: supabase-js then keeps the login, and
 * "Sign out" would have done nothing at all, without a word. (Elsewhere the account stays signed in.)
 */
export async function forgetLogin(): Promise<void> {
  // (the library's own name for it: nothing here may ever guess it wrong, or people would lose their login with an update)
  const { storageKey } = supabase.auth as unknown as { storageKey: string };
  await AsyncStorage.removeItem(storageKey);
  // with no login left there is nobody to sign out on the server, so all this does is to tell the app
  await supabase.auth.signOut({ scope: 'local' });
}

// The login is kept fresh by a timer. On a phone it stops while the app is put away and checks at once on return
// (Supabase's own advice for React Native; browsers do this by themselves).
if (Platform.OS !== 'web') {
  AppState.addEventListener('change', state => {
    if (state === 'active') supabase.auth.startAutoRefresh().catch(() => {});
    else if (state === 'background') supabase.auth.stopAutoRefresh().catch(() => {});
  });
}

// Keep password checks and password recovery out of the app's persistent session.
export const passwordCheckClient = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    storageKey: 'password-check',
    autoRefreshToken: false,
    persistSession: false,
    detectSessionInUrl: false,
  },
});
