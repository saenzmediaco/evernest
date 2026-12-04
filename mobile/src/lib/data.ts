import { supabase } from './supabase';

export const CATEGORIES = ['Firsts', 'Growth', 'Feeding', 'Health', 'Other'] as const;
export type Category = (typeof CATEGORIES)[number];

export type Child = {
  id: string;
  parent_id: string;
  name: string;
  /** Can be empty for children first added on the website. */
  birthdate: string | null;
};

export type MediaType = 'photo' | 'video';

export type Milestone = {
  id: string;
  child_id: string;
  created_by: string | null;
  title: string;
  category: string;
  happened_on: string;
  story: string;
  media_path: string | null;
  media_type: MediaType | null;
  created_at: string;
  /** Short-lived private link to the photo or video, filled in after loading. */
  media_url?: string | null;
};

/** A photo or video picked on the phone, not uploaded yet. */
export type LocalMedia = {
  uri: string;
  type: MediaType;
  mimeType?: string | null;
  fileName?: string | null;
};

const BUCKET = 'media';
const LINK_SECONDS = 60 * 60 * 6;

function fail(error: { message: string } | null): void {
  if (error) throw new Error(error.message);
}

// ---------- Children ----------

export async function getMyChild(): Promise<Child | null> {
  const { data, error } = await supabase
    .from('children')
    .select('id, parent_id, name, birthdate')
    .order('created_at', { ascending: true })
    .limit(1);
  fail(error);
  return data?.[0] ?? null;
}

export async function createChild(name: string, birthDate: string): Promise<Child> {
  const { data, error } = await supabase
    .from('children')
    .insert({ name, birthdate: birthDate })
    .select('id, parent_id, name, birthdate')
    .single();
  fail(error);
  return data as Child;
}

export async function updateChild(id: string, name: string, birthDate: string): Promise<Child> {
  const { data, error } = await supabase
    .from('children')
    .update({ name, birthdate: birthDate })
    .eq('id', id)
    .select('id, parent_id, name, birthdate')
    .single();
  fail(error);
  return data as Child;
}

// ---------- Milestones ----------

async function withMediaLinks(rows: Milestone[]): Promise<Milestone[]> {
  const paths = rows.map((r) => r.media_path).filter((p): p is string => !!p);
  if (paths.length === 0) return rows;
  const { data, error } = await supabase.storage.from(BUCKET).createSignedUrls(paths, LINK_SECONDS);
  fail(error);
  const byPath = new Map((data ?? []).map((d) => [d.path, d.signedUrl]));
  return rows.map((r) => ({ ...r, media_url: r.media_path ? byPath.get(r.media_path) ?? null : null }));
}

export async function listMilestones(childId: string): Promise<Milestone[]> {
  const { data, error } = await supabase
    .from('milestones')
    .select('*')
    .eq('child_id', childId)
    .order('happened_on', { ascending: false })
    .order('created_at', { ascending: false });
  fail(error);
  return withMediaLinks((data ?? []) as Milestone[]);
}

export async function getMilestone(id: string): Promise<Milestone | null> {
  const { data, error } = await supabase.from('milestones').select('*').eq('id', id).maybeSingle();
  fail(error);
  if (!data) return null;
  const [m] = await withMediaLinks([data as Milestone]);
  return m;
}

function extensionFor(media: LocalMedia): string {
  const fromName = media.fileName?.split('.').pop();
  if (fromName && fromName.length <= 5) return fromName.toLowerCase();
  const fromUri = media.uri.split('?')[0].split('.').pop();
  if (fromUri && fromUri.length <= 5) return fromUri.toLowerCase();
  return media.type === 'video' ? 'mp4' : 'jpg';
}

function contentTypeFor(media: LocalMedia, ext: string): string {
  if (media.mimeType) return media.mimeType;
  if (media.type === 'video') return ext === 'mov' ? 'video/quicktime' : 'video/mp4';
  if (ext === 'png') return 'image/png';
  if (ext === 'heic') return 'image/heic';
  return 'image/jpeg';
}

function randomName(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

async function uploadMedia(childId: string, media: LocalMedia): Promise<string> {
  const ext = extensionFor(media);
  const path = `${childId}/${randomName()}.${ext}`;
  const body = await (await fetch(media.uri)).arrayBuffer();
  const { error } = await supabase.storage
    .from(BUCKET)
    .upload(path, body, { contentType: contentTypeFor(media, ext), upsert: false });
  if (error) {
    if (/maximum allowed size|too large|413/i.test(error.message)) {
      throw new Error('That file is too big (the limit is 50 MB). Try a shorter video.');
    }
    throw new Error(error.message);
  }
  return path;
}

async function removeMedia(path: string | null): Promise<void> {
  if (!path) return;
  // A leftover file is harmless, so a failure here is not shown to the user.
  await supabase.storage.from(BUCKET).remove([path]);
}

export type MilestoneInput = {
  title: string;
  category: string;
  happenedOn: string;
  story: string;
};

export async function createMilestone(childId: string, input: MilestoneInput, media: LocalMedia | null): Promise<Milestone> {
  const mediaPath = media ? await uploadMedia(childId, media) : null;
  const { data, error } = await supabase
    .from('milestones')
    .insert({
      child_id: childId,
      title: input.title,
      category: input.category,
      happened_on: input.happenedOn,
      story: input.story,
      media_path: mediaPath,
      media_type: media?.type ?? null,
    })
    .select('*')
    .single();
  if (error) {
    await removeMedia(mediaPath);
    throw new Error(error.message);
  }
  return data as Milestone;
}

/**
 * Updates the words and date. `media` replaces the photo or video when given;
 * `removeExisting` drops the current one without a replacement.
 */
export async function updateMilestone(
  existing: Milestone,
  input: MilestoneInput,
  media: LocalMedia | null,
  removeExisting: boolean,
): Promise<Milestone> {
  let mediaPath = existing.media_path;
  let mediaType = existing.media_type;
  if (media) {
    mediaPath = await uploadMedia(existing.child_id, media);
    mediaType = media.type;
  } else if (removeExisting) {
    mediaPath = null;
    mediaType = null;
  }
  const { data, error } = await supabase
    .from('milestones')
    .update({
      title: input.title,
      category: input.category,
      happened_on: input.happenedOn,
      story: input.story,
      media_path: mediaPath,
      media_type: mediaType,
    })
    .eq('id', existing.id)
    .select('*')
    .single();
  if (error) {
    if (media) await removeMedia(mediaPath);
    throw new Error(error.message);
  }
  if (mediaPath !== existing.media_path) await removeMedia(existing.media_path);
  return data as Milestone;
}

export async function deleteMilestone(m: Milestone): Promise<void> {
  const { error } = await supabase.from('milestones').delete().eq('id', m.id);
  fail(error);
  await removeMedia(m.media_path);
}
