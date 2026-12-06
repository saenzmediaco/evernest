import * as Linking from 'expo-linking';
import { supabase } from './supabase';

/** Where Supabase sends people back after they tap a password-reset email link. */
export function resetRedirectUrl(): string {
  return Linking.createURL('reset-password');
}

/**
 * If `url` is a Supabase sign-in link (a one-time code after ?), signs in with it.
 * Links that carry sign-in tokens directly are ignored: with the code flow, a link only works
 * on the phone that asked for it.
 * Returns the link's type, e.g. 'recovery' for a password reset, or null if it wasn't one.
 */
export async function handleAuthLink(url: string | null): Promise<string | null> {
  if (!url) return null;
  const params = new URLSearchParams();
  for (const part of [url.split('#')[1], url.split('?')[1]?.split('#')[0]]) {
    if (part) new URLSearchParams(part).forEach((v, k) => params.set(k, v));
  }
  const code = params.get('code');
  if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (error) throw new Error('That link only works on the phone where you asked for it, and only once. Ask for a new one from this phone.');
    return url.includes('reset-password') ? 'recovery' : 'signin';
  }
  if (params.get('error_description')) throw new Error(params.get('error_description')!.replace(/\+/g, ' '));
  return null;
}
