import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';
import { AppState, Platform } from 'react-native';
import 'react-native-url-polyfill/auto';

import { noteRequests } from './freshness';

const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error(
    'Missing EXPO_PUBLIC_SUPABASE_URL or EXPO_PUBLIC_SUPABASE_ANON_KEY in .env',
  );
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    // Supabase's default storage supports both the browser and Expo's static web renderer.
    storage: Platform.OS === 'web' ? undefined : AsyncStorage,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
  global: { fetch: noteRequests((input, init) => fetch(input, init)) },
});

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
