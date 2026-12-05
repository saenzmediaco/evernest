import { Image } from 'expo-image';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useVideoPlayer, VideoView } from 'expo-video';
import { VoicePlayer } from '../../components/Voice';
import { useCallback, useState } from 'react';
import { ActivityIndicator, Alert, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BackIcon, HeartIcon, PhotoIcon } from '../../components/Icons';
import { ErrorText, SecondaryButton } from '../../components/ui';
import { useApp } from '../../lib/AppContext';
import {
  addNote,
  addToAlbum,
  type Album,
  albumsForMoment,
  canEdit,
  createAlbum,
  deleteMilestone,
  deleteNote,
  type ExtraMedia,
  getMilestone,
  listAlbums,
  listExtraMedia,
  listNotes,
  type Milestone,
  type Note,
  peopleInMoment,
  type Person,
  removeFromAlbum,
  setHeart,
} from '../../lib/data';
import { ageLabel, formatDate } from '../../lib/dates';
import { fonts } from '../../theme';
import { makeStyles, useTheme } from '../../lib/ThemeContext';

export default function MilestoneDetail() {
  const s = useStyles();
  const { colors, categoryColor } = useTheme();
  const insets = useSafeAreaInsets();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { child, userId } = useApp();
  const editor = canEdit(child?.role);
  const [m, setM] = useState<Milestone | null | undefined>(undefined);
  const [notes, setNotes] = useState<Note[]>([]);
  const [draft, setDraft] = useState('');
  const [posting, setPosting] = useState(false);
  const [error, setError] = useState('');
  const [extras, setExtras] = useState<ExtraMedia[]>([]);
  const [people, setPeople] = useState<Person[]>([]);
  const [albums, setAlbums] = useState<Album[]>([]);
  const [shown, setShown] = useState<{ uri: string; type: 'photo' | 'video'; key: string } | null>(null);

  const load = useCallback(() => {
    Promise.all([getMilestone(id, userId ?? undefined), listNotes(id)])
      .then(([mm, nn]) => {
        setM(mm);
        setNotes(nn);
      })
      .catch((e) => setError(e instanceof Error ? e.message : String(e)));
    // Extra photos, people and albums come from the step 2 database update; quietly skip them if it hasn't run.
    Promise.all([listExtraMedia(id), peopleInMoment(id), albumsForMoment(id)])
      .then(([x, p, a]) => {
        setExtras(x);
        setPeople(p);
        setAlbums(a);
      })
      .catch(() => {});
  }, [id, userId]);

  async function chooseAlbum() {
    if (!m || !child) return;
    try {
      const all = await listAlbums(child.id);
      const inIds = new Set(albums.map((a) => a.id));
      const options = all.filter((a) => !inIds.has(a.id)).slice(0, 6);
      Alert.alert('Add to an album', undefined, [
        ...options.map((a) => ({
          text: a.title,
          onPress: async () => {
            try {
              await addToAlbum(a.id, [m.id]);
              setAlbums((list) => [...list, a]);
            } catch (e) {
              setError(e instanceof Error ? e.message : 'Could not add to the album.');
            }
          },
        })),
        {
          text: 'New album…',
          onPress: () => {
            if (Platform.OS !== 'ios') {
              router.push({ pathname: '/albums', params: { add: m.id } });
              return;
            }
            Alert.prompt('New album', 'Give it a name', async (name) => {
              if (!name?.trim()) return;
              try {
                const a = await createAlbum(child.id, name, 'custom', [m.id]);
                setAlbums((list) => [...list, a]);
              } catch (e) {
                setError(e instanceof Error ? e.message : 'Could not make the album.');
              }
            });
          },
        },
        { text: 'Cancel', style: 'cancel' as const },
      ]);
    } catch {
      setError('Albums need a one-time database update. See the setup steps.');
    }
  }

  async function takeOutOfAlbum(a: Album) {
    if (!m) return;
    try {
      await removeFromAlbum(a.id, m.id);
      setAlbums((list) => list.filter((x) => x.id !== a.id));
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not take it out of the album.');
    }
  }

  useFocusEffect(load);

  async function toggleHeart() {
    if (!m || !userId) return;
    const on = !m.hearted_by_me;
    setM({ ...m, hearted_by_me: on, heart_count: (m.heart_count ?? 0) + (on ? 1 : -1) });
    try {
      await setHeart(m.id, userId, on);
    } catch (e) {
      setM(m);
      setError(e instanceof Error ? e.message : 'Could not save your heart.');
    }
  }

  async function postNote() {
    if (!m || !draft.trim()) return;
    setPosting(true);
    setError('');
    try {
      await addNote(m.id, draft.trim());
      setDraft('');
      setNotes(await listNotes(m.id));
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not post your note.');
    } finally {
      setPosting(false);
    }
  }

  function confirmDeleteNote(n: Note) {
    Alert.alert('Delete this note?', undefined, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            await deleteNote(n.id);
            setNotes((list) => list.filter((x) => x.id !== n.id));
          } catch (e) {
            setError(e instanceof Error ? e.message : 'Could not delete the note.');
          }
        },
      },
    ]);
  }

  function confirmDelete() {
    if (!m) return;
    Alert.alert('Delete this milestone?', 'The photo or video, voice note and story will be removed for good.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            await deleteMilestone(m);
            router.back();
          } catch (e) {
            setError(e instanceof Error ? e.message : 'Could not delete. Please try again.');
          }
        },
      },
    ]);
  }

  const back = (
    <Pressable accessibilityRole="button" accessibilityLabel="Back to timeline" onPress={() => router.back()} style={[s.back, { top: insets.top + 8 }]}>
      <BackIcon />
    </Pressable>
  );

  if (m === undefined) {
    return (
      <View style={s.center}>
        {error ? <ErrorText>{error}</ErrorText> : <ActivityIndicator color={colors.sage} />}
        {back}
      </View>
    );
  }
  if (m === null) {
    return (
      <View style={s.center}>
        <Text style={s.title}>This milestone was deleted.</Text>
        {back}
      </View>
    );
  }

  const by = m.created_by && m.created_by === userId ? 'you' : 'a parent';
  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: colors.cream }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingBottom: insets.bottom + 32 }}>
        <View style={[s.hero, { backgroundColor: categoryColor(m.category).soft, height: 340 + insets.top }]}>
          {shown ? (
            shown.type === 'video' ? (
              <VideoBlock key={shown.key} uri={shown.uri} />
            ) : (
              <Image source={{ uri: shown.uri, cacheKey: shown.key }} style={StyleSheet.absoluteFill} contentFit="cover" accessibilityLabel={`Photo: ${m.title}`} />
            )
          ) : m.media_type === 'video' && m.media_url ? (
            <VideoBlock uri={m.media_url} />
          ) : m.media_type === 'photo' && m.media_url ? (
            <Image
              source={{ uri: m.media_url, cacheKey: m.media_path ?? undefined }}
              style={StyleSheet.absoluteFill}
              contentFit="cover"
              accessibilityLabel={`Photo: ${m.title}`}
            />
          ) : (
            <PhotoIcon size={64} />
          )}
        </View>

        {extras.length > 0 && (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.strip}>
            {[
              ...(m.media_url && m.media_type ? [{ key: m.media_path ?? 'cover', uri: m.media_url, type: m.media_type }] : []),
              ...extras.filter((x) => x.media_url).map((x) => ({ key: x.media_path, uri: x.media_url!, type: x.media_type })),
            ].map((x, i) => {
              const on = shown ? shown.key === x.key : i === 0;
              return (
                <Pressable
                  key={x.key}
                  accessibilityRole="button"
                  accessibilityLabel={`Show ${x.type} ${i + 1}`}
                  onPress={() => setShown(x)}
                  style={[s.stripThumb, on && { borderColor: colors.sage }]}
                >
                  {x.type === 'photo' ? <Image source={{ uri: x.uri, cacheKey: x.key }} style={StyleSheet.absoluteFill} contentFit="cover" /> : <Text style={s.stripVideo}>Video</Text>}
                </Pressable>
              );
            })}
          </ScrollView>
        )}

        <View style={{ padding: 20, gap: 6 }}>
          <Text style={[s.kicker, { color: categoryColor(m.category).text }]}>
            {m.category}
            {child?.birthdate ? ` · ${ageLabel(child.birthdate, m.happened_on)} old` : ''}
          </Text>
          <Text accessibilityRole="header" style={s.title}>{m.title}</Text>
          <Text style={s.meta}>
            {formatDate(m.happened_on)} · added by {by}
            {m.audience === 'parents' ? ' · just parents can see this' : m.audience === 'some' ? ' · parents and chosen family can see this' : ''}
          </Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={m.hearted_by_me ? 'Remove your heart' : 'Give this a heart'}
            accessibilityState={{ selected: !!m.hearted_by_me }}
            onPress={toggleHeart}
            style={s.heart}
          >
            <HeartIcon size={20} filled={m.hearted_by_me} />
            <Text style={s.heartText}>
              {m.heart_count ? `${m.heart_count} ${m.heart_count === 1 ? 'heart' : 'hearts'}` : 'Heart'}
            </Text>
          </Pressable>

          {(m.place || people.length > 0) && (
            <Text style={s.meta}>
              {people.length ? `With ${people.map((p) => p.name).join(', ')}` : ''}
              {people.length && m.place ? ' · ' : ''}
              {m.place ? `at ${m.place}` : ''}
            </Text>
          )}

          {m.voice_url ? (
            <View style={{ marginTop: 14 }}>
              <VoicePlayer url={m.voice_url} seconds={m.voice_seconds} />
            </View>
          ) : null}

          <Text style={s.section}>The story</Text>
          <Text style={s.story}>{m.story || 'No story yet. Tap Edit to add one.'}</Text>

          {(albums.length > 0 || editor) && (
            <>
              <Text style={s.section}>Albums</Text>
              <View style={s.albumRow}>
                {albums.map((a) => (
                  <Pressable
                    key={a.id}
                    accessibilityRole="button"
                    accessibilityHint={editor ? 'Opens the album. Long press to take this moment out.' : 'Opens the album'}
                    onPress={() => router.push({ pathname: '/album/[id]', params: { id: a.id } })}
                    onLongPress={editor ? () => takeOutOfAlbum(a) : undefined}
                    style={s.albumPill}
                  >
                    <Text style={s.albumText}>{a.title}</Text>
                  </Pressable>
                ))}
                {editor && (
                  <Pressable accessibilityRole="button" onPress={chooseAlbum} style={[s.albumPill, s.albumAdd]}>
                    <Text style={[s.albumText, { color: colors.sage }]}>+ Add to album</Text>
                  </Pressable>
                )}
              </View>
            </>
          )}

          <Text style={s.section}>From the family</Text>
          {notes.length === 0 ? <Text style={s.meta}>No notes yet. Be the first to leave one.</Text> : null}
          <View style={{ gap: 10, marginTop: 4 }}>
            {notes.map((n) => {
              const mine = n.user_id === userId;
              return (
                <Pressable
                  key={n.id}
                  onLongPress={mine || editor ? () => confirmDeleteNote(n) : undefined}
                  accessibilityHint={mine || editor ? 'Long press to delete' : undefined}
                  style={s.note}
                >
                  <Text style={s.noteText}>
                    <Text style={{ ...fonts.bodyBold }}>{mine ? 'You' : n.name} </Text>
                    {n.body}
                  </Text>
                </Pressable>
              );
            })}
          </View>
          <View style={s.compose}>
            <TextInput
              accessibilityLabel="Leave a note"
              value={draft}
              onChangeText={setDraft}
              placeholder="Leave a note…"
              placeholderTextColor="#8A8FA3"
              multiline
              maxLength={1000}
              style={s.composeInput}
            />
            <Pressable
              accessibilityRole="button"
              onPress={postNote}
              disabled={!draft.trim() || posting}
              style={[s.post, (!draft.trim() || posting) && { backgroundColor: colors.sageDisabled }]}
            >
              {posting ? <ActivityIndicator color="#fff" /> : <Text style={s.postText}>Post</Text>}
            </Pressable>
          </View>

          <ErrorText>{error}</ErrorText>
          {editor && (
            <View style={{ flexDirection: 'row', gap: 10, marginTop: 24 }}>
              <SecondaryButton label="Edit" onPress={() => router.push({ pathname: '/add', params: { id: m.id } })} style={{ flex: 1 }} />
              <SecondaryButton label="Delete" onPress={confirmDelete} color={colors.danger} style={{ flex: 1 }} />
            </View>
          )}
        </View>
      </ScrollView>
      {back}
    </KeyboardAvoidingView>
  );
}

function VideoBlock({ uri }: { uri: string }) {
  const player = useVideoPlayer(uri, (p) => {
    p.loop = false;
  });
  return <VideoView player={player} style={StyleSheet.absoluteFill} contentFit="contain" nativeControls fullscreenOptions={{ enable: true }} />;
}

const useStyles = makeStyles((colors) => ({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, backgroundColor: colors.cream },
  hero: { alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  back: {
    position: 'absolute',
    left: 16,
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(255,255,255,.92)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  kicker: { ...fonts.bodyBold, fontSize: 12, color: colors.sage, textTransform: 'uppercase', letterSpacing: 0.5 },
  title: { ...fonts.display, fontSize: 28, color: colors.ink, lineHeight: 34 },
  meta: { ...fonts.body, fontSize: 13, color: colors.muted },
  section: { ...fonts.bodyBold, fontSize: 13, color: colors.muted, textTransform: 'uppercase', letterSpacing: 0.5, marginTop: 20 },
  heart: { flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-start', minHeight: 44, paddingHorizontal: 14, borderRadius: 22, backgroundColor: colors.paper, marginTop: 8 },
  heartText: { ...fonts.bodyBold, fontSize: 14, color: colors.ink },
  note: { padding: 14, borderRadius: 20, backgroundColor: colors.paper },
  noteText: { ...fonts.body, fontSize: 14, color: colors.ink, lineHeight: 20 },
  compose: { flexDirection: 'row', alignItems: 'flex-end', gap: 8, marginTop: 12 },
  composeInput: { flex: 1, minHeight: 44, maxHeight: 120, paddingHorizontal: 14, paddingTop: 11, paddingBottom: 11, borderRadius: 22, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.paper, ...fonts.body, fontSize: 15, color: colors.ink },
  post: { height: 44, paddingHorizontal: 18, borderRadius: 22, backgroundColor: colors.sage, alignItems: 'center', justifyContent: 'center' },
  postText: { ...fonts.bodyBold, fontSize: 15, color: colors.onSage },
  story: { ...fonts.body, fontSize: 16, color: colors.ink, lineHeight: 25 },
  strip: { gap: 8, paddingHorizontal: 20, paddingTop: 12 },
  stripThumb: { width: 64, height: 64, borderRadius: 16, overflow: 'hidden', borderWidth: 3, borderColor: 'transparent', backgroundColor: colors.sageSoft, alignItems: 'center', justifyContent: 'center' },
  stripVideo: { ...fonts.bodyBold, fontSize: 12, color: colors.ink },
  albumRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 6 },
  albumPill: { minHeight: 38, paddingHorizontal: 14, borderRadius: 19, backgroundColor: colors.paperWarm, justifyContent: 'center' },
  albumAdd: { backgroundColor: 'transparent', borderWidth: 2, borderStyle: 'dashed', borderColor: colors.sage },
  albumText: { ...fonts.bodyBold, fontSize: 14, color: colors.ink },
}));
