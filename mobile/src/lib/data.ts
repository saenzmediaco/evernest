import { supabase } from './supabase';

export const CATEGORIES = ['Firsts', 'Growth', 'Feeding', 'Health', 'Other'] as const;
export type Category = (typeof CATEGORIES)[number];

export type Role = 'owner' | 'coparent' | 'family';
export type Audience = 'family' | 'parents' | 'some';

export type Child = {
  id: string;
  parent_id: string;
  name: string;
  /** Can be empty for children first added on the website. */
  birthdate: string | null;
  /** The signed-in person's role in this child's nest. */
  role: Role;
  /** The family's last name, for "The Saenz Nest". Empty until set (needs the step 4 update). */
  family_name?: string;
  /** Color scheme id for this nest (see themes.ts). Empty means the default. */
  theme?: string;
  /** Profile photo in the media bucket (needs the step 7 update), and a signed link to show it. */
  avatar_path?: string | null;
  avatar_url?: string | null;
  /** Sizes and interests for family (needs the step 12 update). Empty when not set. */
  clothing_size?: string;
  shoe_size?: string;
  interests?: string;
  about_updated_at?: string | null;
};

/** "The Saenz Nest", or "Mila's nest" when no family name is set. */
export function nestTitle(c: Pick<Child, 'name' | 'family_name'>): string {
  const f = c.family_name?.trim();
  return f ? `The ${f} Nest` : `${c.name}’s nest`;
}

export const canEdit = (role: Role | undefined) => role === 'owner' || role === 'coparent';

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
  audience: Audience;
  /** Where it happened; empty when not given. */
  place?: string;
  created_at: string;
  heart_count?: number;
  hearted_by_me?: boolean;
  note_count?: number;
  /** How many more photos or videos beyond the cover. */
  extra_count?: number;
  /** Short-lived private link to the photo or video, filled in after loading. */
  media_url?: string | null;
  /** Voice note (step 6 database update); empty before it is run. */
  voice_path?: string | null;
  voice_seconds?: number | null;
  voice_url?: string | null;
};

/** A voice note recorded on the phone, not uploaded yet. */
export type LocalVoice = { uri: string; seconds: number };

/** What to do with a moment's voice note when saving: keep it, replace it, or remove it. */
export type VoiceChange = { kind: 'keep' } | { kind: 'new'; voice: LocalVoice } | { kind: 'remove' };

/** A photo or video picked on the phone, not uploaded yet. */
export type LocalMedia = {
  uri: string;
  type: MediaType;
  mimeType?: string | null;
  fileName?: string | null;
};

const BUCKET = 'media';
// Links to private files last an hour, so someone removed from a nest soon loses access.
const LINK_SECONDS = 60 * 60;

/** Thrown when something needs EverNest Plus; screens show the Plus screen for its reason. */
export class PlusRequiredError extends Error {
  constructor(public reason: string, message: string) {
    super(message);
  }
}

export const isPlusError = (e: unknown): e is PlusRequiredError => e instanceof PlusRequiredError;

function fail(error: { message: string } | null): void {
  if (!error) return;
  const m = /PLUS_REQUIRED:(\w+)\s*(.*)/.exec(error.message);
  if (m) throw new PlusRequiredError(m[1], m[2] || 'This is part of EverNest Plus.');
  throw new Error(error.message);
}

// ---------- Children ----------

const CHILD_COLS = 'id, parent_id, name, birthdate';

/** Every nest the signed-in person belongs to, oldest first. */
export async function listMyChildren(userId: string): Promise<Child[]> {
  const { data, error } = await supabase
    .from('child_members')
    .select(`role, created_at, children (${CHILD_COLS})`)
    .eq('user_id', userId)
    .order('created_at', { ascending: true });
  fail(error);
  type Row = { role: Role; children: Omit<Child, 'role'> | Omit<Child, 'role'>[] | null };
  const list = ((data ?? []) as unknown as Row[]).flatMap((r) => {
    const c = Array.isArray(r.children) ? r.children[0] : r.children;
    return c ? [{ ...c, role: r.role }] : [];
  });
  // Read separately so the app still works before the step 4 database update adds the column.
  if (list.length) {
    const ids = list.map((c) => c.id);
    const { data: names, error: e2 } = await supabase.from('children').select('id, family_name').in('id', ids);
    if (!e2) {
      const byId = new Map((names ?? []).map((n) => [n.id as string, (n.family_name as string) ?? '']));
      list.forEach((c) => (c.family_name = byId.get(c.id) ?? ''));
    }
    // Color scheme needs the step 5 database update; without it every nest uses the default.
    const { data: themes, error: e3 } = await supabase.from('children').select('id, theme').in('id', ids);
    if (!e3) {
      const byId = new Map((themes ?? []).map((n) => [n.id as string, (n.theme as string) ?? '']));
      list.forEach((c) => (c.theme = byId.get(c.id) ?? ''));
    }
    // Sizes and interests need the step 12 database update; without it the card stays hidden.
    const { data: about, error: e5 } = await supabase.from('children').select('id, clothing_size, shoe_size, interests, about_updated_at').in('id', ids);
    if (!e5) {
      type About = Pick<Child, 'id' | 'clothing_size' | 'shoe_size' | 'interests' | 'about_updated_at'>;
      const byId = new Map(((about ?? []) as About[]).map((n) => [n.id, n]));
      list.forEach((c) => {
        const a = byId.get(c.id);
        c.clothing_size = a?.clothing_size ?? '';
        c.shoe_size = a?.shoe_size ?? '';
        c.interests = a?.interests ?? '';
        c.about_updated_at = a?.about_updated_at ?? null;
      });
    }
    // Profile photo needs the step 7 database update; without it no photo shows.
    const { data: photos, error: e4 } = await supabase.from('children').select('id, avatar_path').in('id', ids);
    if (!e4) {
      const byId = new Map((photos ?? []).map((n) => [n.id as string, (n.avatar_path as string | null) ?? null]));
      list.forEach((c) => (c.avatar_path = byId.get(c.id) ?? null));
      const paths = list.map((c) => c.avatar_path).filter((p): p is string => !!p);
      if (paths.length) {
        const { data: links } = await supabase.storage.from(BUCKET).createSignedUrls(paths, LINK_SECONDS);
        const urls = new Map((links ?? []).map((d) => [d.path, d.signedUrl]));
        list.forEach((c) => (c.avatar_url = c.avatar_path ? urls.get(c.avatar_path) ?? null : null));
      }
    }
  }
  return list;
}

export async function createChild(name: string, birthDate: string): Promise<Child> {
  const { data, error } = await supabase.from('children').insert({ name, birthdate: birthDate }).select(CHILD_COLS).single();
  fail(error);
  return { ...(data as Omit<Child, 'role'>), role: 'owner' };
}

export async function setChildTheme(childId: string, theme: string): Promise<void> {
  const { error } = await supabase.from('children').update({ theme }).eq('id', childId);
  if (error && /theme/.test(error.message)) throw new Error('Color schemes need the step 5 database update. Run 005_themes.sql in Supabase.');
  fail(error);
}

const PHOTO_SETUP = 'Profile photos need one more database step: run supabase/007_child_photo.sql in Supabase (SQL Editor > New query > Run).';

/** The widest iPhone screen, in pixels. */
const AVATAR_WIDTH = 1320;

/** Sets (uri) or removes (null) the child's profile photo. Big photos are shrunk to fill a phone's width sharply on Home. */
export async function setChildPhoto(child: Child, uri: string | null): Promise<void> {
  let path: string | null = null;
  if (uri) {
    const { ImageManipulator, SaveFormat } = await import('expo-image-manipulator');
    const original = await ImageManipulator.manipulate(uri).renderAsync();
    const image = original.width > AVATAR_WIDTH ? await ImageManipulator.manipulate(original).resize({ width: AVATAR_WIDTH }).renderAsync() : original;
    const small = await image.saveAsync({ compress: 0.85, format: SaveFormat.JPEG });
    path = `${child.id}/avatar-${randomName()}.jpg`;
    const body = await (await fetch(small.uri)).arrayBuffer();
    const { error: upError } = await supabase.storage.from(BUCKET).upload(path, body, { contentType: 'image/jpeg', upsert: false });
    fail(upError);
  }
  const { error } = await supabase.from('children').update({ avatar_path: path }).eq('id', child.id);
  if (error) {
    await removeMedia(path);
    if (/avatar_path/.test(error.message)) throw new Error(PHOTO_SETUP);
    fail(error);
  }
  await removeMedia(child.avatar_path);
}

export async function updateChild(child: Child, name: string, birthDate: string, familyName?: string): Promise<Child> {
  const changesFamily = familyName !== undefined && familyName !== (child.family_name ?? '');
  const { data, error } = await supabase
    .from('children')
    .update({ name, birthdate: birthDate, ...(changesFamily ? { family_name: familyName } : {}) })
    .eq('id', child.id)
    .select(CHILD_COLS)
    .single();
  if (error && /family_name/.test(error.message)) throw new Error('Family name needs the step 4 database update. Run 004_letters_sharing.sql in Supabase.');
  fail(error);
  return { ...(data as Omit<Child, 'role'>), role: child.role, family_name: changesFamily ? familyName : child.family_name };
}

/** Interests are saved as one line, separated by commas. */
export function splitInterests(s: string | undefined): string[] {
  return (s ?? '')
    .split(/[,\n]/)
    .map((x) => x.trim())
    .filter(Boolean);
}

const ABOUT_SETUP = 'Sizes and interests need one more database step: run supabase/012_about.sql in Supabase (SQL Editor > New query > Run).';

/** Saves the child's clothing size, shoe size and interests (parents and co-parents only). */
export async function setChildAbout(childId: string, about: { clothing_size: string; shoe_size: string; interests: string }): Promise<void> {
  const clean = {
    clothing_size: about.clothing_size.trim().slice(0, 40),
    shoe_size: about.shoe_size.trim().slice(0, 40),
    interests: splitInterests(about.interests).join(', ').slice(0, 600),
    about_updated_at: new Date().toISOString(),
  };
  const { error } = await supabase.from('children').update(clean).eq('id', childId);
  if (error && /clothing_size|shoe_size|interests|about_updated_at/.test(error.message)) throw new Error(ABOUT_SETUP);
  fail(error);
}

// ---------- People and sharing ----------

export async function getMyName(userId: string): Promise<string | null> {
  const { data, error } = await supabase.from('profiles').select('display_name').eq('id', userId).maybeSingle();
  fail(error);
  return data?.display_name ?? null;
}

export async function setMyName(userId: string, name: string): Promise<void> {
  const { error } = await supabase.from('profiles').upsert({ id: userId, display_name: name, updated_at: new Date().toISOString() });
  fail(error);
}

async function namesFor(userIds: string[]): Promise<Map<string, string>> {
  const ids = [...new Set(userIds)];
  if (!ids.length) return new Map();
  const { data, error } = await supabase.from('profiles').select('id, display_name').in('id', ids);
  fail(error);
  return new Map((data ?? []).map((p) => [p.id as string, p.display_name as string]));
}

export type Member = { user_id: string; role: Role; name: string };

export async function listMembers(childId: string): Promise<Member[]> {
  const { data, error } = await supabase
    .from('child_members')
    .select('user_id, role, created_at')
    .eq('child_id', childId)
    .order('created_at', { ascending: true });
  fail(error);
  const rows = (data ?? []) as { user_id: string; role: Role }[];
  const names = await namesFor(rows.map((r) => r.user_id));
  return rows.map((r) => ({ user_id: r.user_id, role: r.role, name: names.get(r.user_id) ?? 'Someone without a name yet' }));
}

export async function removeMember(childId: string, userId: string): Promise<void> {
  const { data, error } = await supabase.from('child_members').delete().eq('child_id', childId).eq('user_id', userId).select('user_id');
  fail(error);
  if (!data?.length) throw new Error('Only the parent who started this nest can remove people.');
}

export type Invite = { id: string; code: string; role: 'coparent' | 'family'; label: string; expires_at: string; accepted_at: string | null };

export async function listOpenInvites(childId: string): Promise<Invite[]> {
  const { data, error } = await supabase
    .from('child_invites')
    .select('id, code, role, label, expires_at, accepted_at')
    .eq('child_id', childId)
    .is('accepted_at', null)
    .gt('expires_at', new Date().toISOString())
    .order('created_at', { ascending: false });
  fail(error);
  return (data ?? []) as Invite[];
}

export async function createInvite(childId: string, role: 'coparent' | 'family', label: string): Promise<Invite> {
  const { data, error } = await supabase.rpc('create_invite', { cid: childId, invite_role: role, invite_label: label });
  fail(error);
  return data as Invite;
}

export async function cancelInvite(id: string): Promise<void> {
  const { error } = await supabase.from('child_invites').delete().eq('id', id);
  fail(error);
}

/** Returns the joined child's id. */
export async function joinWithCode(code: string): Promise<string> {
  // Database step 11. Wrong codes come back as { error } so the try is still counted.
  const { data, error } = await supabase.rpc('join_nest', { invite_code: code });
  fail(error);
  const out = (data ?? {}) as { child_id?: string; error?: string };
  if (!out.child_id) throw new Error(out.error ?? 'That code didn’t work. Check it and try again.');
  return out.child_id;
}

// ---------- Milestones ----------

type RawMilestone = Milestone & { milestone_hearts?: { user_id: string }[]; milestone_notes?: { id: string }[]; milestone_media?: { id: string }[] };

function withCounts(rows: RawMilestone[], userId: string | undefined): Milestone[] {
  return rows.map(({ milestone_hearts, milestone_notes, milestone_media, ...m }) => ({
    ...m,
    extra_count: milestone_media?.length ?? 0,
    heart_count: milestone_hearts?.length ?? 0,
    hearted_by_me: !!userId && !!milestone_hearts?.some((h) => h.user_id === userId),
    note_count: milestone_notes?.length ?? 0,
  }));
}

const MILESTONE_SELECT = '*, milestone_hearts(user_id), milestone_notes(id), milestone_media(id)';

async function withMediaLinks(rows: Milestone[]): Promise<Milestone[]> {
  const paths = rows.flatMap((r) => [r.media_path, r.voice_path]).filter((p): p is string => !!p);
  if (paths.length === 0) return rows;
  const { data, error } = await supabase.storage.from(BUCKET).createSignedUrls(paths, LINK_SECONDS);
  fail(error);
  const byPath = new Map((data ?? []).map((d) => [d.path, d.signedUrl]));
  return rows.map((r) => ({
    ...r,
    media_url: r.media_path ? byPath.get(r.media_path) ?? null : null,
    voice_url: r.voice_path ? byPath.get(r.voice_path) ?? null : null,
  }));
}

export async function listMilestones(childId: string, userId?: string): Promise<Milestone[]> {
  const { data, error } = await supabase
    .from('milestones')
    .select(MILESTONE_SELECT)
    .eq('child_id', childId)
    .order('happened_on', { ascending: false })
    .order('created_at', { ascending: false });
  fail(error);
  return withMediaLinks(withCounts((data ?? []) as RawMilestone[], userId));
}

export async function getMilestone(id: string, userId?: string): Promise<Milestone | null> {
  const { data, error } = await supabase.from('milestones').select(MILESTONE_SELECT).eq('id', id).maybeSingle();
  fail(error);
  if (!data) return null;
  const [m] = await withMediaLinks(withCounts([data as RawMilestone], userId));
  return m;
}

export async function setHeart(milestoneId: string, userId: string, on: boolean): Promise<void> {
  const { error } = on
    ? await supabase
        .from('milestone_hearts')
        .upsert({ milestone_id: milestoneId, user_id: userId }, { onConflict: 'milestone_id,user_id', ignoreDuplicates: true })
    : await supabase.from('milestone_hearts').delete().eq('milestone_id', milestoneId).eq('user_id', userId);
  fail(error);
}

export type Note = { id: string; user_id: string; body: string; created_at: string; name: string };

export async function listNotes(milestoneId: string): Promise<Note[]> {
  const { data, error } = await supabase
    .from('milestone_notes')
    .select('id, user_id, body, created_at')
    .eq('milestone_id', milestoneId)
    .order('created_at', { ascending: true });
  fail(error);
  const rows = (data ?? []) as Omit<Note, 'name'>[];
  const names = await namesFor(rows.map((r) => r.user_id));
  return rows.map((r) => ({ ...r, name: names.get(r.user_id) ?? 'Family' }));
}

export async function addNote(milestoneId: string, body: string): Promise<void> {
  const { error } = await supabase.from('milestone_notes').insert({ milestone_id: milestoneId, body });
  fail(error);
}

export async function deleteNote(id: string): Promise<void> {
  const { error } = await supabase.from('milestone_notes').delete().eq('id', id);
  fail(error);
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

async function uploadVoice(childId: string, voice: LocalVoice): Promise<string> {
  const path = `${childId}/${randomName()}.m4a`;
  const body = await (await fetch(voice.uri)).arrayBuffer();
  const { error } = await supabase.storage.from(BUCKET).upload(path, body, { contentType: 'audio/mp4', upsert: false });
  if (error) throw new Error(error.message);
  return path;
}

function voiceMissing(message: string) {
  return /voice_(path|seconds)/.test(message);
}

const VOICE_SETUP = 'Voice notes need one more database step: run supabase/006_voice.sql in Supabase (SQL Editor > New query > Run).';

async function removeMedia(path: string | null | undefined): Promise<void> {
  if (!path) return;
  // A leftover file is harmless, so a failure here is not shown to the user.
  await supabase.storage.from(BUCKET).remove([path]);
}

export type MilestoneInput = {
  title: string;
  category: string;
  happenedOn: string;
  story: string;
  audience: Audience;
  place: string;
};

export async function createMilestone(
  childId: string,
  input: MilestoneInput,
  media: LocalMedia | null,
  voice: LocalVoice | null = null,
): Promise<Milestone> {
  const mediaPath = media ? await uploadMedia(childId, media) : null;
  let voicePath: string | null = null;
  try {
    voicePath = voice ? await uploadVoice(childId, voice) : null;
  } catch (e) {
    await removeMedia(mediaPath);
    throw e;
  }
  const { data, error } = await supabase
    .from('milestones')
    .insert({
      child_id: childId,
      title: input.title,
      category: input.category,
      happened_on: input.happenedOn,
      story: input.story,
      audience: input.audience,
      // Only sent when used, so saving still works before the step 2 database update.
      ...(input.place ? { place: input.place } : {}),
      media_path: mediaPath,
      media_type: media?.type ?? null,
      // Only sent when used, so saving still works before the step 6 database update.
      ...(voicePath ? { voice_path: voicePath, voice_seconds: Math.round(voice!.seconds) } : {}),
    })
    .select('*')
    .single();
  if (error) {
    await removeMedia(mediaPath);
    await removeMedia(voicePath);
    fail(voiceMissing(error.message) ? { message: VOICE_SETUP } : error);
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
  voiceChange: VoiceChange = { kind: 'keep' },
): Promise<Milestone> {
  let voicePath = existing.voice_path ?? null;
  let voiceSeconds = existing.voice_seconds ?? null;
  if (voiceChange.kind === 'new') {
    voicePath = await uploadVoice(existing.child_id, voiceChange.voice);
    voiceSeconds = Math.round(voiceChange.voice.seconds);
  } else if (voiceChange.kind === 'remove') {
    voicePath = null;
    voiceSeconds = null;
  }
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
      audience: input.audience,
      ...(input.place || existing.place ? { place: input.place } : {}),
      media_path: mediaPath,
      media_type: mediaType,
      ...(voiceChange.kind !== 'keep' ? { voice_path: voicePath, voice_seconds: voiceSeconds } : {}),
    })
    .eq('id', existing.id)
    .select('*')
    .single();
  if (error) {
    if (media) await removeMedia(mediaPath);
    if (voiceChange.kind === 'new') await removeMedia(voicePath);
    fail(voiceMissing(error.message) ? { message: VOICE_SETUP } : error);
    throw new Error(error.message);
  }
  if (mediaPath !== existing.media_path) await removeMedia(existing.media_path);
  if (voicePath !== (existing.voice_path ?? null)) await removeMedia(existing.voice_path);
  return data as Milestone;
}

export async function deleteMilestone(m: Milestone): Promise<void> {
  const extras = await listExtraMedia(m.id).catch(() => [] as ExtraMedia[]);
  const { error } = await supabase.from('milestones').delete().eq('id', m.id);
  fail(error);
  await removeMedia(m.media_path);
  await removeMedia(m.voice_path);
  for (const x of extras) await removeMedia(x.media_path);
}

// ---------- More photos per moment ----------

export type ExtraMedia = { id: string; milestone_id: string; media_path: string; media_type: MediaType; position: number; media_url?: string | null };

export const listExtraMedia = (milestoneId: string) => extraMediaWhere('milestone_id', milestoneId);

/** Every moment's extra photos and videos in a nest, for swiping through many moments at once. */
export const listChildExtraMedia = (childId: string) => extraMediaWhere('child_id', childId);

async function extraMediaWhere(column: 'milestone_id' | 'child_id', id: string): Promise<ExtraMedia[]> {
  const { data, error } = await supabase
    .from('milestone_media')
    .select('id, milestone_id, media_path, media_type, position')
    .eq(column, id)
    .order('position', { ascending: true })
    .order('created_at', { ascending: true });
  fail(error);
  const rows = (data ?? []) as ExtraMedia[];
  if (!rows.length) return rows;
  const { data: links, error: linkError } = await supabase.storage.from(BUCKET).createSignedUrls(rows.map((r) => r.media_path), LINK_SECONDS);
  fail(linkError);
  const byPath = new Map((links ?? []).map((d) => [d.path, d.signedUrl]));
  return rows.map((r) => ({ ...r, media_url: byPath.get(r.media_path) ?? null }));
}

/** Uploads extra photos or videos one by one, after the existing ones. */
export async function addExtraMedia(m: Pick<Milestone, 'id' | 'child_id'>, files: LocalMedia[], startAt = 0): Promise<void> {
  for (let i = 0; i < files.length; i++) {
    const path = await uploadMedia(m.child_id, files[i]);
    const { error } = await supabase
      .from('milestone_media')
      .insert({ milestone_id: m.id, child_id: m.child_id, media_path: path, media_type: files[i].type, position: startAt + i });
    if (error) {
      await removeMedia(path);
      fail(error);
    }
  }
}

export async function removeExtraMedia(item: ExtraMedia): Promise<void> {
  const { error } = await supabase.from('milestone_media').delete().eq('id', item.id);
  fail(error);
  await removeMedia(item.media_path);
}

// ---------- People in moments ----------

export type Person = { id: string; child_id: string; name: string };

export async function listPeople(childId: string): Promise<Person[]> {
  const { data, error } = await supabase.from('people').select('id, child_id, name').eq('child_id', childId).order('name');
  fail(error);
  return (data ?? []) as Person[];
}

export async function addPerson(childId: string, name: string): Promise<Person> {
  const clean = name.trim().replace(/\s+/g, ' ');
  const { data, error } = await supabase.from('people').insert({ child_id: childId, name: clean }).select('id, child_id, name').single();
  if (error) {
    if (/duplicate|unique/i.test(error.message)) {
      const existing = (await listPeople(childId)).find((p) => p.name.toLowerCase() === clean.toLowerCase());
      if (existing) return existing;
    }
    throw new Error(error.message);
  }
  return data as Person;
}

export async function peopleInMoment(milestoneId: string): Promise<Person[]> {
  const { data, error } = await supabase.from('milestone_people').select('people (id, child_id, name)').eq('milestone_id', milestoneId);
  fail(error);
  type Row = { people: Person | Person[] | null };
  return ((data ?? []) as unknown as Row[]).flatMap((r) => (Array.isArray(r.people) ? r.people : r.people ? [r.people] : []));
}

/** Makes the moment's people exactly this list. */
export async function setPeopleInMoment(milestoneId: string, personIds: string[]): Promise<void> {
  const current = (await peopleInMoment(milestoneId)).map((p) => p.id);
  const toAdd = personIds.filter((id) => !current.includes(id));
  const toRemove = current.filter((id) => !personIds.includes(id));
  if (toAdd.length) {
    const { error } = await supabase.from('milestone_people').insert(toAdd.map((person_id) => ({ milestone_id: milestoneId, person_id })));
    fail(error);
  }
  if (toRemove.length) {
    const { error } = await supabase.from('milestone_people').delete().eq('milestone_id', milestoneId).in('person_id', toRemove);
    fail(error);
  }
}

// ---------- Albums ----------

export const ALBUM_KINDS = ['custom', 'birthday', 'holiday', 'trip', 'month', 'event', 'firsts', 'family'] as const;
export type AlbumKind = (typeof ALBUM_KINDS)[number];
export type Album = { id: string; child_id: string; title: string; kind: AlbumKind; created_at: string; item_count?: number; item_ids?: string[] };

export async function listAlbums(childId: string): Promise<Album[]> {
  const { data, error } = await supabase
    .from('albums')
    .select('id, child_id, title, kind, created_at, album_items(milestone_id)')
    .eq('child_id', childId)
    .order('created_at', { ascending: false });
  fail(error);
  type Row = Album & { album_items?: { milestone_id: string }[] };
  return ((data ?? []) as Row[]).map(({ album_items, ...a }) => ({
    ...a,
    item_count: album_items?.length ?? 0,
    item_ids: (album_items ?? []).map((i) => i.milestone_id),
  }));
}

export async function getAlbum(id: string): Promise<Album | null> {
  const { data, error } = await supabase.from('albums').select('id, child_id, title, kind, created_at').eq('id', id).maybeSingle();
  fail(error);
  return (data as Album) ?? null;
}

export async function createAlbum(childId: string, title: string, kind: AlbumKind = 'custom', milestoneIds: string[] = []): Promise<Album> {
  const { data, error } = await supabase
    .from('albums')
    .insert({ child_id: childId, title: title.trim(), kind })
    .select('id, child_id, title, kind, created_at')
    .single();
  fail(error);
  const album = data as Album;
  if (milestoneIds.length) await addToAlbum(album.id, milestoneIds);
  return album;
}

export async function renameAlbum(id: string, title: string): Promise<void> {
  const { error } = await supabase.from('albums').update({ title: title.trim() }).eq('id', id);
  fail(error);
}

export async function deleteAlbum(id: string): Promise<void> {
  const { error } = await supabase.from('albums').delete().eq('id', id);
  fail(error);
}

export async function addToAlbum(albumId: string, milestoneIds: string[]): Promise<void> {
  if (!milestoneIds.length) return;
  const { error } = await supabase
    .from('album_items')
    .upsert(milestoneIds.map((milestone_id) => ({ album_id: albumId, milestone_id })), { onConflict: 'album_id,milestone_id', ignoreDuplicates: true });
  fail(error);
}

export async function removeFromAlbum(albumId: string, milestoneId: string): Promise<void> {
  const { error } = await supabase.from('album_items').delete().eq('album_id', albumId).eq('milestone_id', milestoneId);
  fail(error);
}

export async function albumsForMoment(milestoneId: string): Promise<Album[]> {
  const { data, error } = await supabase.from('album_items').select('albums (id, child_id, title, kind, created_at)').eq('milestone_id', milestoneId);
  fail(error);
  type Row = { albums: Album | Album[] | null };
  return ((data ?? []) as unknown as Row[]).flatMap((r) => (Array.isArray(r.albums) ? r.albums : r.albums ? [r.albums] : []));
}

// ---------- Search ----------

export type SearchFilters = {
  q?: string;
  from?: string | null;
  to?: string | null;
  category?: string | null;
  personId?: string | null;
  albumId?: string | null;
};

/** Finds moments the signed-in person is allowed to see. Newest first, up to 200. */
export async function searchMemories(childId: string, f: SearchFilters, userId?: string): Promise<Milestone[]> {
  const { data, error } = await supabase
    .rpc('search_memories', {
      cid: childId,
      q: f.q?.trim() ?? '',
      from_date: f.from ?? null,
      to_date: f.to ?? null,
      cat: f.category ?? null,
      person: f.personId ?? null,
      album: f.albumId ?? null,
    })
    .select(MILESTONE_SELECT);
  if (error && /search_memories|function/i.test(error.message)) {
    throw new Error('Search needs a one-time database update. Run the new setup file in Supabase (see the setup steps).');
  }
  fail(error);
  return withMediaLinks(withCounts((data ?? []) as RawMilestone[], userId));
}

export async function getMilestonesByIds(ids: string[], userId?: string): Promise<Milestone[]> {
  if (!ids.length) return [];
  const { data, error } = await supabase.from('milestones').select(MILESTONE_SELECT).in('id', ids);
  fail(error);
  const rows = await withMediaLinks(withCounts((data ?? []) as RawMilestone[], userId));
  const order = new Map(ids.map((id, i) => [id, i]));
  return rows.sort((a, b) => (order.get(a.id) ?? 0) - (order.get(b.id) ?? 0));
}

// ---------- AI (runs in Supabase Edge Functions; the AI key never sits in the app) ----------

/** Calls one of EverNest's server functions and turns its error replies into plain messages. */
async function callFunction<T>(name: string, body: Record<string, unknown>): Promise<T> {
  const { data, error } = await supabase.functions.invoke(name, { body });
  if (error) {
    const ctx = (error as { context?: Response }).context;
    let message = '';
    try {
      const body = ctx ? ((await ctx.json()) as { error?: string; plus?: string }) : {};
      message = body.error ?? '';
      if (body.plus) throw new PlusRequiredError(body.plus, message || 'This is part of EverNest Plus.');
    } catch (e) {
      if (e instanceof PlusRequiredError) throw e;
      // Not JSON: fall through to the general message.
    }
    if (!message && /not found|404/i.test(error.message)) message = 'The AI assistant isn’t installed on the server yet.';
    throw new Error(message || 'Couldn’t reach the assistant. Check your connection and try again.');
  }
  return data as T;
}

/** Permanently deletes the signed-in account (see supabase/functions/delete-account). */
export async function deleteAccount(): Promise<void> {
  try {
    await callFunction<{ ok: boolean }>('delete-account', {});
  } catch (e) {
    const m = e instanceof Error ? e.message : '';
    throw new Error(/assistant/.test(m) ? 'Couldn’t reach EverNest to delete your account. Check your connection and try again.' : m);
  }
}

export type AskTurn = { role: 'user' | 'assistant'; content: string };
export type AskAnswer = { answer: string; moment_ids: string[]; found: boolean };

export async function askMemories(childId: string, question: string, history: AskTurn[], today: string): Promise<AskAnswer> {
  return callFunction<AskAnswer>('ask', { childId, question, history, today });
}

// ---------- Monthly recaps ----------

export type Recap = {
  id: string;
  child_id: string;
  month: string; // 'YYYY-MM-01'
  title: string;
  story: string;
  highlights: { moment_id: string; text: string }[];
  moment_ids: string[];
  shared_with_family: boolean;
  updated_at: string;
};

export async function listRecaps(childId: string): Promise<Recap[]> {
  const { data, error } = await supabase.from('monthly_recaps').select('*').eq('child_id', childId).order('month', { ascending: false });
  fail(error);
  return (data ?? []) as Recap[];
}

export async function getRecap(childId: string, month: string): Promise<Recap | null> {
  const { data, error } = await supabase.from('monthly_recaps').select('*').eq('child_id', childId).eq('month', `${month}-01`).maybeSingle();
  fail(error);
  return (data as Recap) ?? null;
}

/** Writes (or rewrites) the recap for 'YYYY-MM' with AI, saved as the month's recap. */
export async function makeRecap(childId: string, month: string): Promise<Recap> {
  const res = await callFunction<{ recap: Recap }>('recap', { childId, month });
  return res.recap;
}

export async function saveRecap(id: string, changes: Partial<Pick<Recap, 'title' | 'story' | 'shared_with_family'>>): Promise<void> {
  const { error } = await supabase.from('monthly_recaps').update(changes).eq('id', id);
  fail(error);
}

export async function deleteRecap(id: string): Promise<void> {
  const { error } = await supabase.from('monthly_recaps').delete().eq('id', id);
  fail(error);
}

// ---------- Share a moment with chosen people ----------

/** False until the step 4 database update has been run. */
export async function viewersReady(): Promise<boolean> {
  const { error } = await supabase.from('milestone_viewers').select('user_id').limit(1);
  return !error;
}

export async function listViewers(milestoneId: string): Promise<string[]> {
  const { data, error } = await supabase.from('milestone_viewers').select('user_id').eq('milestone_id', milestoneId);
  fail(error);
  return (data ?? []).map((r) => r.user_id as string);
}

export async function setViewers(milestoneId: string, userIds: string[]): Promise<void> {
  const current = await listViewers(milestoneId);
  const drop = current.filter((id) => !userIds.includes(id));
  const add = userIds.filter((id) => !current.includes(id));
  if (drop.length) fail((await supabase.from('milestone_viewers').delete().eq('milestone_id', milestoneId).in('user_id', drop)).error);
  if (add.length) fail((await supabase.from('milestone_viewers').insert(add.map((user_id) => ({ milestone_id: milestoneId, user_id })))).error);
}

// ---------- Milestone stories (AI help with the words) ----------

export type StoryDraftInput = { title: string; category: string; happenedOn: string; place: string; people: string[]; notes: string };

/** Turns the parent's own notes into a short story. Adds no facts that aren't in the notes. */
export async function draftStory(childId: string, input: StoryDraftInput): Promise<string> {
  const r = await callFunction<{ story: string }>('story', { childId, ...input });
  return r.story;
}

// ---------- Letters to the future ----------

const LETTERS = 'letters';

export type Letter = {
  id: string;
  child_id: string;
  author_id: string;
  title: string;
  body: string;
  open_on: string;
  audience: 'parents' | 'family';
  photo_paths: string[];
  created_at: string;
  author_name?: string;
  photo_urls?: string[];
};

export type SealedLetter = { id: string; author_id: string; open_on: string; created_at: string; author_name?: string };

export type LetterInput = { title: string; body: string; openOn: string; audience: 'parents' | 'family' };

/** Letters this person can read: their own (sealed or not) and opened ones shared with them. */
export async function listLetters(childId: string): Promise<Letter[]> {
  const { data, error } = await supabase.from('future_letters').select('*').eq('child_id', childId).order('open_on', { ascending: true });
  fail(error);
  const rows = (data ?? []) as Letter[];
  const names = await namesFor([...new Set(rows.map((r) => r.author_id))]);
  return rows.map((r) => ({ ...r, author_name: names.get(r.author_id) ?? 'Family' }));
}

/** Who has a sealed letter waiting and when it opens, never what it says. */
export async function listSealedLetters(childId: string): Promise<SealedLetter[]> {
  const { data, error } = await supabase.rpc('sealed_letters', { cid: childId });
  fail(error);
  const rows = (data ?? []) as SealedLetter[];
  const names = await namesFor([...new Set(rows.map((r) => r.author_id))]);
  return rows.map((r) => ({ ...r, author_name: names.get(r.author_id) ?? 'Family' }));
}

export async function getLetter(id: string): Promise<Letter | null> {
  const { data, error } = await supabase.from('future_letters').select('*').eq('id', id).maybeSingle();
  fail(error);
  if (!data) return null;
  const l = data as Letter;
  const names = await namesFor([l.author_id]);
  let photo_urls: string[] = [];
  if (l.photo_paths.length) {
    const { data: links, error: e2 } = await supabase.storage.from(LETTERS).createSignedUrls(l.photo_paths, LINK_SECONDS);
    fail(e2);
    photo_urls = (links ?? []).map((x) => x.signedUrl).filter((u): u is string => !!u);
  }
  return { ...l, author_name: names.get(l.author_id) ?? 'Family', photo_urls };
}

async function uploadLetterPhoto(l: Pick<Letter, 'id' | 'child_id'>, media: LocalMedia): Promise<string> {
  const ext = extensionFor(media);
  const path = `${l.child_id}/${l.id}/${randomName()}.${ext}`;
  const body = await (await fetch(media.uri)).arrayBuffer();
  const { error } = await supabase.storage.from(LETTERS).upload(path, body, { contentType: contentTypeFor(media, ext), upsert: false });
  if (error) throw new Error(/too large|maximum|413/i.test(error.message) ? 'That photo is too big (the limit is 20 MB).' : error.message);
  return path;
}

export async function saveLetter(
  childId: string,
  existing: Letter | null,
  input: LetterInput,
  newPhotos: LocalMedia[],
  dropPaths: string[],
): Promise<Letter> {
  const fields = { title: input.title, body: input.body, open_on: input.openOn, audience: input.audience };
  const { data, error } = existing
    ? await supabase.from('future_letters').update(fields).eq('id', existing.id).select('*').single()
    : await supabase.from('future_letters').insert({ child_id: childId, ...fields }).select('*').single();
  fail(error);
  const saved = data as Letter;
  const keep = saved.photo_paths.filter((p) => !dropPaths.includes(p));
  const added: string[] = [];
  for (const p of newPhotos) added.push(await uploadLetterPhoto(saved, p));
  if (dropPaths.length || added.length) {
    const { data: d2, error: e2 } = await supabase
      .from('future_letters')
      .update({ photo_paths: [...keep, ...added] })
      .eq('id', saved.id)
      .select('*')
      .single();
    fail(e2);
    if (dropPaths.length) await supabase.storage.from(LETTERS).remove(dropPaths);
    return d2 as Letter;
  }
  return saved;
}

export async function deleteLetter(l: Letter): Promise<void> {
  const { error } = await supabase.from('future_letters').delete().eq('id', l.id);
  fail(error);
  if (l.photo_paths.length) await supabase.storage.from(LETTERS).remove(l.photo_paths);
}

// ---------- EverNest Plus ----------

export type PlanLimits = {
  children: number;
  videos: number;
  video_seconds: number;
  family: number;
  story_month: number;
  ask: number;
  recaps: number;
  letters: number;
  themes: number;
  /** Voice notes on moments: 0 means they're part of Plus only. */
  voice: number;
};

export type PlanUsage = { children: number; videos: number; family: number; letters: number; story_month: number; recaps: number };

export type PlanInfo = {
  /** False until the paywall is switched on at launch: everyone has Plus until then. */
  live: boolean;
  /** This person, or this nest's parents, have Plus. */
  plus: boolean;
  /** This person pays themselves (or has lifetime). */
  own: boolean;
  source: string | null;
  expires_at: string | null;
  will_renew: boolean | null;
  limits: PlanLimits;
  usage: PlanUsage;
};

export const FREE_LIMITS: PlanLimits = { children: 1, videos: 10, video_seconds: 60, family: 5, story_month: 5, ask: 0, recaps: 1, letters: 1, themes: 3, voice: 0 };

/** The plan, free limits and usage for this nest. Null until the step 8 database update is run. */
export async function getPlan(childId: string | null): Promise<PlanInfo | null> {
  const { data, error } = await supabase.rpc('my_plan', { cid: childId });
  if (error || !data) return null;
  const p = data as PlanInfo;
  return { ...p, limits: { ...FREE_LIMITS, ...(p.limits ?? {}) } };
}

// ---------- Songs on repeat ----------

export type Song = {
  id: string;
  child_id: string;
  created_by: string | null;
  title: string;
  artist: string;
  heard_on: string;
  note: string;
  artwork_url: string | null;
  preview_url: string | null;
  link_url: string | null;
  created_at: string;
};

export type SongInput = Pick<Song, 'title' | 'artist' | 'heard_on' | 'note' | 'artwork_url' | 'preview_url' | 'link_url'>;

/** Newest first, so the song on repeat right now is at the top. */
export async function listSongs(childId: string): Promise<Song[]> {
  const { data, error } = await supabase
    .from('songs')
    .select('*')
    .eq('child_id', childId)
    .order('heard_on', { ascending: false })
    .order('created_at', { ascending: false });
  fail(error);
  return (data ?? []) as Song[];
}

export async function getSong(id: string): Promise<Song | null> {
  const { data, error } = await supabase.from('songs').select('*').eq('id', id).maybeSingle();
  fail(error);
  return (data as Song) ?? null;
}

export async function saveSong(childId: string, existingId: string | null, input: SongInput): Promise<Song> {
  const { data, error } = existingId
    ? await supabase.from('songs').update(input).eq('id', existingId).select('*').single()
    : await supabase.from('songs').insert({ child_id: childId, ...input }).select('*').single();
  fail(error);
  return data as Song;
}

export async function deleteSong(id: string): Promise<void> {
  const { error } = await supabase.from('songs').delete().eq('id', id);
  fail(error);
}

/** Something family did on this nest's moments: a heart or a note. Newest first. */
export type ActivityItem = {
  kind: 'heart' | 'note';
  key: string;
  user_id: string;
  name: string;
  milestone_id: string;
  title: string;
  body?: string;
  created_at: string;
};

/** Recent hearts and notes on this child's moments from everyone but me (newest first). */
export async function listActivity(childId: string, userId: string | undefined, limit = 60): Promise<ActivityItem[]> {
  const [hearts, notes] = await Promise.all([
    supabase
      .from('milestone_hearts')
      .select('milestone_id, user_id, created_at, milestones!inner(child_id, title)')
      .eq('milestones.child_id', childId)
      .order('created_at', { ascending: false })
      .limit(limit),
    supabase
      .from('milestone_notes')
      .select('id, milestone_id, user_id, body, created_at, milestones!inner(child_id, title)')
      .eq('milestones.child_id', childId)
      .order('created_at', { ascending: false })
      .limit(limit),
  ]);
  fail(hearts.error);
  fail(notes.error);
  type Row = { id?: string; milestone_id: string; user_id: string; body?: string; created_at: string; milestones: { title: string } | { title: string }[] | null };
  const titleOf = (r: Row) => (Array.isArray(r.milestones) ? r.milestones[0]?.title : r.milestones?.title) ?? 'a moment';
  const rows: Omit<ActivityItem, 'name'>[] = [
    ...((hearts.data ?? []) as Row[]).map((r) => ({ kind: 'heart' as const, key: `h-${r.milestone_id}-${r.user_id}`, user_id: r.user_id, milestone_id: r.milestone_id, title: titleOf(r), created_at: r.created_at })),
    ...((notes.data ?? []) as Row[]).map((r) => ({ kind: 'note' as const, key: `n-${r.id}`, user_id: r.user_id, milestone_id: r.milestone_id, title: titleOf(r), body: r.body, created_at: r.created_at })),
  ]
    .filter((r) => r.user_id !== userId)
    .sort((a, b) => (a.created_at < b.created_at ? 1 : -1))
    .slice(0, limit);
  const names = await namesFor(rows.map((r) => r.user_id));
  return rows.map((r) => ({ ...r, name: names.get(r.user_id) ?? 'Family' }));
}

/** After a purchase or restore: asks the server to record it now. True when Plus is on. */
export async function syncPlus(): Promise<boolean> {
  const r = await callFunction<{ plus: boolean }>('plus-sync', {});
  return !!r.plus;
}

/** Founding family places left, or null before the step 13 database update. */
export async function lifetimeLeft(): Promise<number | null> {
  const { data, error } = await supabase.rpc('lifetime_left');
  if (error || typeof data !== 'number') return null;
  return data;
}
