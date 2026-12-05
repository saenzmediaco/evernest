import { Image } from 'expo-image';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useVideoPlayer, VideoView } from 'expo-video';
import { useCallback, useState } from 'react';
import { ActivityIndicator, Alert, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BackIcon, HeartIcon, PhotoIcon } from '../../components/Icons';
import { ErrorText, SecondaryButton } from '../../components/ui';
import { useApp } from '../../lib/AppContext';
import { addNote, canEdit, deleteMilestone, deleteNote, getMilestone, listNotes, setHeart, type Milestone, type Note } from '../../lib/data';
import { ageLabel, formatDate } from '../../lib/dates';
import { categoryColor, colors, fonts } from '../../theme';

export default function MilestoneDetail() {
  const insets = useSafeAreaInsets();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { child, userId } = useApp();
  const editor = canEdit(child?.role);
  const [m, setM] = useState<Milestone | null | undefined>(undefined);
  const [notes, setNotes] = useState<Note[]>([]);
  const [draft, setDraft] = useState('');
  const [posting, setPosting] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(() => {
    Promise.all([getMilestone(id, userId ?? undefined), listNotes(id)])
      .then(([mm, nn]) => {
        setM(mm);
        setNotes(nn);
      })
      .catch((e) => setError(e instanceof Error ? e.message : String(e)));
  }, [id, userId]);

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
    Alert.alert('Delete this milestone?', 'The photo or video and the story will be removed for good.', [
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
          {m.media_type === 'video' && m.media_url ? (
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

        <View style={{ padding: 20, gap: 6 }}>
          <Text style={[s.kicker, { color: categoryColor(m.category).text }]}>
            {m.category}
            {child?.birthdate ? ` · ${ageLabel(child.birthdate, m.happened_on)} old` : ''}
          </Text>
          <Text accessibilityRole="header" style={s.title}>{m.title}</Text>
          <Text style={s.meta}>
            {formatDate(m.happened_on)} · added by {by}
            {m.audience === 'parents' ? ' · just parents can see this' : ''}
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

          <Text style={s.section}>The story</Text>
          <Text style={s.story}>{m.story || 'No story yet. Tap Edit to add one.'}</Text>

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
                    <Text style={{ fontFamily: fonts.bodyBold }}>{mine ? 'You' : n.name} </Text>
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

const s = StyleSheet.create({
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
  kicker: { fontFamily: fonts.bodyBold, fontSize: 12, color: colors.sage, textTransform: 'uppercase', letterSpacing: 0.5 },
  title: { fontFamily: fonts.display, fontSize: 28, color: colors.ink, lineHeight: 34 },
  meta: { fontFamily: fonts.body, fontSize: 13, color: colors.muted },
  section: { fontFamily: fonts.bodyBold, fontSize: 13, color: colors.muted, textTransform: 'uppercase', letterSpacing: 0.5, marginTop: 20 },
  heart: { flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-start', minHeight: 44, paddingHorizontal: 14, borderRadius: 22, backgroundColor: '#fff', marginTop: 8 },
  heartText: { fontFamily: fonts.bodyBold, fontSize: 14, color: colors.ink },
  note: { padding: 14, borderRadius: 20, backgroundColor: '#fff' },
  noteText: { fontFamily: fonts.body, fontSize: 14, color: colors.ink, lineHeight: 20 },
  compose: { flexDirection: 'row', alignItems: 'flex-end', gap: 8, marginTop: 12 },
  composeInput: { flex: 1, minHeight: 44, maxHeight: 120, paddingHorizontal: 14, paddingTop: 11, paddingBottom: 11, borderRadius: 22, borderWidth: 1, borderColor: colors.line, backgroundColor: '#fff', fontFamily: fonts.body, fontSize: 15, color: colors.ink },
  post: { height: 44, paddingHorizontal: 18, borderRadius: 22, backgroundColor: colors.sage, alignItems: 'center', justifyContent: 'center' },
  postText: { fontFamily: fonts.bodyBold, fontSize: 15, color: '#fff' },
  story: { fontFamily: fonts.body, fontSize: 16, color: colors.ink, lineHeight: 25 },
});
