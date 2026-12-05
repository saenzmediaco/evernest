import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Notifications from 'expo-notifications';
import { fromISODate } from './dates';

const KEY = (letterId: string) => `evernest.letterReminder.${letterId}`;

Notifications.setNotificationHandler({
  handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: false, shouldSetBadge: false }),
});

/**
 * Reminds this phone at 9 AM on the day a letter opens. Returns false if notifications are off.
 * The reminder never includes what the letter says.
 */
export async function scheduleLetterReminder(letterId: string, childName: string, openOn: string): Promise<boolean> {
  await cancelLetterReminder(letterId);
  const when = fromISODate(openOn);
  when.setHours(9, 0, 0, 0);
  if (when.getTime() <= Date.now()) return true;
  let perm = await Notifications.getPermissionsAsync();
  if (!perm.granted && perm.canAskAgain) perm = await Notifications.requestPermissionsAsync();
  if (!perm.granted) return false;
  const id = await Notifications.scheduleNotificationAsync({
    content: { title: 'A letter just opened 💌', body: `A letter to ${childName} is ready to read in EverNest.`, data: { letterId } },
    trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: when },
  });
  await AsyncStorage.setItem(KEY(letterId), id);
  return true;
}

export async function cancelLetterReminder(letterId: string): Promise<void> {
  const id = await AsyncStorage.getItem(KEY(letterId));
  if (id) {
    await Notifications.cancelScheduledNotificationAsync(id).catch(() => {});
    await AsyncStorage.removeItem(KEY(letterId));
  }
}
