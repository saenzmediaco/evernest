import AsyncStorage from '@react-native-async-storage/async-storage';
import { Directory, File, Paths } from 'expo-file-system';

/**
 * Unfinished letters, kept on this phone only (nothing is uploaded until the letter is sealed).
 * Photos are copied into the app's own folder so the picker's temporary files can go away.
 */
export type LetterDraft = {
  id: string;
  childId: string;
  title: string;
  body: string;
  openOn: string;
  audience: 'parents' | 'family';
  photos: string[];
  updatedAt: string;
};

const KEY = 'evernest.letterDrafts';

async function all(): Promise<LetterDraft[]> {
  try {
    const raw = await AsyncStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as LetterDraft[]) : [];
  } catch {
    return [];
  }
}

async function write(list: LetterDraft[]): Promise<void> {
  await AsyncStorage.setItem(KEY, JSON.stringify(list));
}

function draftDir(): Directory {
  const dir = new Directory(Paths.document, 'letter-drafts');
  if (!dir.exists) dir.create({ intermediates: true });
  return dir;
}

export function newDraftId(): string {
  return `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;
}

export async function listLetterDrafts(childId: string): Promise<LetterDraft[]> {
  return (await all()).filter((d) => d.childId === childId).sort((a, b) => (a.updatedAt < b.updatedAt ? 1 : -1));
}

export async function getLetterDraft(id: string): Promise<LetterDraft | null> {
  return (await all()).find((d) => d.id === id) ?? null;
}

/** Saves the draft. Photos not yet in the drafts folder are copied there. */
export async function saveLetterDraft(d: Omit<LetterDraft, 'updatedAt'>): Promise<LetterDraft> {
  const dir = draftDir();
  const photos = d.photos.map((uri, i) => {
    if (uri.startsWith(dir.uri)) return uri;
    const target = new File(dir, `${d.id}-${Date.now()}-${i}.jpg`);
    new File(uri).copy(target);
    return target.uri;
  });
  const saved: LetterDraft = { ...d, photos, updatedAt: new Date().toISOString() };
  const list = (await all()).filter((x) => x.id !== d.id);
  const old = (await all()).find((x) => x.id === d.id);
  await write([saved, ...list]);
  // Remove photos taken out of the draft.
  for (const uri of old?.photos ?? []) if (!photos.includes(uri)) deleteQuietly(uri);
  return saved;
}

export async function deleteLetterDraft(id: string): Promise<void> {
  const list = await all();
  const d = list.find((x) => x.id === id);
  await write(list.filter((x) => x.id !== id));
  for (const uri of d?.photos ?? []) deleteQuietly(uri);
}

function deleteQuietly(uri: string) {
  try {
    const f = new File(uri);
    if (f.exists) f.delete();
  } catch {
    // A leftover file is harmless.
  }
}

// ---------- Moment drafts ----------

export type DraftMedia = { uri: string; type: 'photo' | 'video'; mimeType?: string | null; fileName?: string | null; duration?: number | null };

/** An unfinished new moment, kept on this phone only. */
export type MomentDraft = {
  id: string;
  childId: string;
  title: string;
  category: string;
  date: string;
  story: string;
  audience: string;
  place: string;
  media: DraftMedia | null;
  extras: DraftMedia[];
  voice: { uri: string; seconds: number } | null;
  people: string[];
  viewers: string[];
  updatedAt: string;
};

const MOMENT_KEY = 'evernest.momentDrafts';

async function allMoments(): Promise<MomentDraft[]> {
  try {
    const raw = await AsyncStorage.getItem(MOMENT_KEY);
    return raw ? (JSON.parse(raw) as MomentDraft[]) : [];
  } catch {
    return [];
  }
}

function momentDir(): Directory {
  const dir = new Directory(Paths.document, 'moment-drafts');
  if (!dir.exists) dir.create({ intermediates: true });
  return dir;
}

function keepFile(uri: string, dir: Directory, base: string): string {
  if (uri.startsWith(dir.uri)) return uri;
  const ext = (uri.split('?')[0].match(/\.(\w{2,5})$/)?.[1] ?? 'bin').toLowerCase();
  const target = new File(dir, `${base}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}.${ext}`);
  new File(uri).copy(target);
  return target.uri;
}

function filesOf(d: MomentDraft | undefined): string[] {
  if (!d) return [];
  return [d.media?.uri, ...d.extras.map((x) => x.uri), d.voice?.uri].filter((u): u is string => !!u);
}

export async function listMomentDrafts(childId: string): Promise<MomentDraft[]> {
  return (await allMoments()).filter((d) => d.childId === childId).sort((a, b) => (a.updatedAt < b.updatedAt ? 1 : -1));
}

export async function getMomentDraft(id: string): Promise<MomentDraft | null> {
  return (await allMoments()).find((d) => d.id === id) ?? null;
}

export async function saveMomentDraft(d: Omit<MomentDraft, 'updatedAt'>): Promise<MomentDraft> {
  const dir = momentDir();
  const saved: MomentDraft = {
    ...d,
    media: d.media ? { ...d.media, uri: keepFile(d.media.uri, dir, d.id) } : null,
    extras: d.extras.map((x) => ({ ...x, uri: keepFile(x.uri, dir, d.id) })),
    voice: d.voice ? { ...d.voice, uri: keepFile(d.voice.uri, dir, d.id) } : null,
    updatedAt: new Date().toISOString(),
  };
  const list = await allMoments();
  const old = list.find((x) => x.id === d.id);
  await AsyncStorage.setItem(MOMENT_KEY, JSON.stringify([saved, ...list.filter((x) => x.id !== d.id)]));
  const keep = filesOf(saved);
  for (const uri of filesOf(old)) if (!keep.includes(uri)) deleteQuietly(uri);
  return saved;
}

export async function deleteMomentDraft(id: string): Promise<void> {
  const list = await allMoments();
  const d = list.find((x) => x.id === id);
  await AsyncStorage.setItem(MOMENT_KEY, JSON.stringify(list.filter((x) => x.id !== id)));
  for (const uri of filesOf(d)) deleteQuietly(uri);
}
