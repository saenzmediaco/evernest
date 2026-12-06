import * as Haptics from 'expo-haptics';
import { Platform } from 'react-native';

/**
 * Gentle taps you can feel, like Apple's own apps. Each one quietly does nothing
 * where the phone can't vibrate (or on the web).
 */
const ok = Platform.OS === 'ios' || Platform.OS === 'android';

/** A light tap: hearts, opening things, pressing the + button. */
export function tap() {
  if (ok) Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
}

/** A tiny tick: picking a filter, a tab or an option. */
export function tick() {
  if (ok) Haptics.selectionAsync().catch(() => {});
}

/** Saved: a moment, a letter, a song or a note. */
export function success() {
  if (ok) Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
}

/** Before something is deleted for good. */
export function warning() {
  if (ok) Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(() => {});
}
