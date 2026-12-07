import AsyncStorage from '@react-native-async-storage/async-storage';

/**
 * Remembers, on this phone only, when someone last looked at something
 * (new moments in a nest, family activity), so the app can show what's new since then.
 */
const key = (what: string, id: string) => `evernest.seen.${what}.${id}`;

export async function lastSeen(what: string, id: string): Promise<string | null> {
  try {
    return await AsyncStorage.getItem(key(what, id));
  } catch {
    return null;
  }
}

export async function markSeen(what: string, id: string, at = new Date().toISOString()): Promise<void> {
  await AsyncStorage.setItem(key(what, id), at).catch(() => {});
}
