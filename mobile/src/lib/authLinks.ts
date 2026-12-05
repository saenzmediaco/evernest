import * as Linking from 'expo-linking';
import { supabase } from './supabase';

/** Where Supabase sends people back after they tap a password-reset email link. */
export function resetRedirectUrl(): string {
  return Linking.createURL('reset-password');
}

/**
 * If `url` is a Supabase sign-in link (tokens after # or ?), signs in with it.
 * Returns the link's type, e.g. 'recovery' for a password reset, or null if it wasn't one.
 */
export async function handleAuthLink(url: string | null): Promise<string | null> {
  if (!url) return null;
  const params = new URLSearchParams();
  for (const part of [url.split('#')[1], url.split('?')[1]?.split('#')[0]]) {
    if (part) new URLSearchParams(part).forEach((v, k) => params.set(k, v));
  }
  const access_token = params.get('access_token');
  const refresh_token = params.get('refresh_token');
  const code = params.get('code');
  if (access_token && refresh_token) {
    const { error } = await supabase.auth.setSession({ access_token, refresh_token });
    if (error) throw error;
    return params.get('type') ?? 'signin';
  }
  if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (error) throw error;
    return url.includes('reset-password') ? 'recovery' : 'signin';
  }
  if (params.get('error_description')) throw new Error(params.get('error_description')!.replace(/\+/g, ' '));
  return null;
}
