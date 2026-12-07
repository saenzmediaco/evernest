import 'react-native-url-polyfill/auto';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';
import { AppState, Platform } from 'react-native';

const url = process.env.EXPO_PUBLIC_SUPABASE_URL ?? '';
const anonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ?? '';

/** False until the .env file has the Supabase address and public key. */
export const isConfigured = url.startsWith('https://') && anonKey.length > 20;

export const supabase = createClient(isConfigured ? url : 'https://example.supabase.co', isConfigured ? anonKey : 'missing-key', {
  auth: {
    storage: Platform.OS === 'web' && typeof window === 'undefined' ? undefined : AsyncStorage,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
    // Email links carry a one-time code that only works on the phone that asked for it,
    // so a link can't be intercepted by another app or used to sign someone into a stranger's account.
    flowType: 'pkce',
  },
});

// Keep the sign-in fresh only while the app is open.
AppState.addEventListener('change', (state) => {
  if (state === 'active') supabase.auth.startAutoRefresh();
  else supabase.auth.stopAutoRefresh();
});
