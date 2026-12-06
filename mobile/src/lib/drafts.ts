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
