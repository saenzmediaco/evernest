/**
 * Keeps the iPhone home screen widgets up to date with the current nest.
 * Widgets need the real installed app: in Expo Go (and on Android) this quietly does nothing.
 */
import { requireOptionalNativeModule } from 'expo';
import { Platform } from 'react-native';
import type { Milestone } from './data';
import { fromISODate, monthsBetween, todayISO } from './dates';
import type { Flashback } from './onthisday';
import type { NestWidgetProps } from '../widgets/EverNestWidgets';

type WidgetsModule = typeof import('../widgets/EverNestWidgets');
type Suggestion = { title: string; hint: string; category?: string };

let mod: WidgetsModule | null | undefined;

/** Loads the widget layouts only when the native widget code is in this build. */
function widgets(): WidgetsModule | null {
  if (mod !== undefined) return mod;
  mod = null;
  if (Platform.OS === 'ios' && requireOptionalNativeModule('ExpoWidgets')) {
    try {
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      mod = require('../widgets/EverNestWidgets') as WidgetsModule;
    } catch {
      mod = null;
    }
  }
  return mod;
}

function update(props: NestWidgetProps) {
  const w = widgets();
  if (!w) return;
  for (const widget of w.ALL_WIDGETS) {
    try {
      widget.updateSnapshot(props);
    } catch {
      // A widget failing to update should never break the app.
    }
  }
}

/** Big number + unit for the age widget: "3" weeks, "08" months, "2" years. */
function age(birth: string | null | undefined): { big: string; unit: string } {
  if (!birth) return { big: '', unit: '' };
  const today = todayISO();
  const days = Math.round((fromISODate(today).getTime() - fromISODate(birth).getTime()) / 86400000);
  if (days < 0) return { big: '', unit: '' };
  if (days < 14) return { big: String(days), unit: days === 1 ? 'day' : 'days' };
  const months = monthsBetween(birth, today);
  if (months < 2) return { big: String(Math.floor(days / 7)), unit: 'weeks' };
  if (months < 24) return { big: String(months).padStart(2, '0'), unit: 'months' };
  const years = Math.floor(months / 12);
  return { big: String(years), unit: years === 1 ? 'year' : 'years' };
}

/** Saves a small copy of a photo where the widgets can read it. Returns its file URL, or ''. */
async function widgetPhoto(m: Milestone | undefined, slot: string): Promise<string> {
  if (!m?.media_url || m.media_type !== 'photo') return '';
  try {
    const { widgetsDirectory } = await import('expo-widgets');
    if (!widgetsDirectory) return '';
    const { Directory, File, Paths } = await import('expo-file-system');
    const { ImageManipulator, SaveFormat } = await import('expo-image-manipulator');
    const dir = new Directory(widgetsDirectory);
    const name = `${slot}-${m.id}.jpg`;
    const target = new File(dir, name);
    if (target.exists) return target.uri;

    const raw = await File.downloadFileAsync(m.media_url, new File(Paths.cache, `widget-${slot}.img`), { idempotent: true });
    // Widgets have little memory, so keep the picture small.
    const image = await ImageManipulator.manipulate(raw.uri).resize({ width: 640 }).renderAsync();
    const saved = await image.saveAsync({ format: SaveFormat.JPEG, compress: 0.8 });
    await new File(saved.uri).copy(target, { overwrite: true });
    raw.delete();
    // Remove older pictures for this slot.
    for (const entry of dir.list()) {
      if (entry instanceof File && entry.name.startsWith(`${slot}-`) && entry.name !== name) entry.delete();
    }
    return target.uri;
  } catch {
    return '';
  }
}

/** Call whenever Home has loaded the nest's moments. */
export async function syncWidgets(input: {
  name: string;
  birthdate: string | null | undefined;
  moments: Milestone[];
  flashbacks: Flashback[];
  suggestions: Suggestion[];
}) {
  if (!widgets()) return;
  const { name, birthdate, moments, flashbacks, suggestions } = input;
  const a = age(birthdate);
  const latest = moments.find((m) => m.media_type === 'photo' && m.media_url) ?? moments[0];
  const flash = flashbacks.find((f) => f.m.media_type === 'photo' && f.m.media_url) ?? flashbacks[0];
  const otd = flash ? { m: flash.m, label: flash.label } : latest ? { m: latest, label: 'Latest moment' } : null;
  const [otdImage, latestImage] = await Promise.all([widgetPhoto(otd?.m, 'otd'), widgetPhoto(latest, 'latest')]);
  const addUrl = (s?: Suggestion) =>
    s ? `evernest://add?title=${encodeURIComponent(s.title)}${s.category ? `&category=${encodeURIComponent(s.category)}` : ''}` : 'evernest://add';

  update({
    name,
    ageBig: a.big,
    ageUnit: a.unit,
    momentCount: moments.length,
    otdLabel: otd?.label ?? '',
    otdTitle: otd?.m.title ?? '',
    otdImage,
    otdUrl: otd ? `evernest://milestone/${otd.m.id}` : 'evernest://',
    latestTitle: latest?.title ?? '',
    latestImage,
    latestUrl: latest ? `evernest://milestone/${latest.id}` : 'evernest://',
    next1Title: suggestions[0]?.title ?? '',
    next1Hint: suggestions[0]?.hint ?? '',
    next1Url: addUrl(suggestions[0]),
    next2Title: suggestions[1]?.title ?? '',
    next2Hint: suggestions[1]?.hint ?? '',
  });
}

/** Call on sign-out or account deletion so no photos stay on the home screen. */
export async function clearWidgets() {
  const w = widgets();
  if (!w) return;
  update(w.EMPTY_WIDGET_PROPS);
  try {
    const { widgetsDirectory } = await import('expo-widgets');
    if (!widgetsDirectory) return;
    const { Directory } = await import('expo-file-system');
    for (const entry of new Directory(widgetsDirectory).list()) entry.delete();
  } catch {
    // Nothing to clean.
  }
}
