import { Image } from 'expo-image';
import { Link, router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { VideoFrame } from '../../components/VideoFrame';
import { useVideoStill } from '../../lib/videoStill';
import { VoicePlayer } from '../../components/Voice';
import { useCallback, useState } from 'react';
import { ActivityIndicator, Animated, FlatList, KeyboardAvoidingView, Platform, Pressable, StyleSheet, Text, TextInput, useWindowDimensions, View } from 'react-native';
import { Dialog } from '../../lib/dialog';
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
import { fonts, lift, radius } from '../../theme';
import { Skeleton } from '../../components/Skeleton';
import { DoubleTapHeart } from '../../components/DoubleTapHeart';
import { success, tap, tick } from '../../lib/haptics';
import { makeStyles, useTheme } from '../../lib/ThemeContext';

/** How far the story sheet slides up over the photo or video. */
const SHEET_OVERLAP = 28;

export default function MilestoneDetail() {
  const s = useStyles();
  const { colors, categoryColor, mode } = useTheme();
  const insets = useSafeAreaInsets();
  const { height: screenH, width: screenW } = useWindowDimensions();
  const [scrollY] = useState(() => new Animated.Value(0));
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
  // Which of the moment's photos is showing, when it has more than one.
  const [slide, setSlide] = useState(0);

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

  // The shape of the moment's first video, so the frame can match it.
  const firstVideo =
    m?.media_type === 'video' && m.media_url
      ? { key: m.media_path, uri: m.media_url }
      : (extras.filter((x) => x.media_type === 'video' && x.media_url).map((x) => ({ key: x.media_path, uri: x.media_url }))[0] ?? null);
  const videoShape = useVideoStill(firstVideo?.key, firstVideo?.uri);

  async function chooseAlbum() {
    if (!m || !child) return;
    try {
      const all = await listAlbums(child.id);
      const inIds = new Set(albums.map((a) => a.id));
      const options = all.filter((a) => !inIds.has(a.id)).slice(0, 6);
      Dialog.alert('Add to an album', undefined, [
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
            Dialog.prompt('New album', 'Give it a name', async (name: string) => {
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
    tap();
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
      success();
      setDraft('');
      setNotes(await listNotes(m.id));
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not post your note.');
    } finally {
      setPosting(false);
    }
  }

  function confirmDeleteNote(n: Note) {
    Dialog.alert('Delete this note?', undefined, [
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
    Dialog.alert('Delete this milestone?', 'The photo or video, voice note and story will be removed for good.', [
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
      {/* Always dark: the circle behind it is white in light and dark mode. */}
      <BackIcon color="#29364D" />
    </Pressable>
  );

  if (m === undefined) {
    // Placeholder shapes of the moment while it loads, so nothing jumps.
    return (
      <View style={{ flex: 1, backgroundColor: colors.cream }}>
        <Skeleton height={Math.round(screenH * 0.58)} r={0} />
        <View style={[s.sheet, { gap: 12, paddingHorizontal: 20 }]}>
          <View style={s.grab} />
          {error ? (
            <ErrorText>{error}</ErrorText>
          ) : (
            <>
              <Skeleton width="30%" height={12} r={6} />
              <Skeleton width="75%" height={28} r={10} />
              <Skeleton width="50%" height={13} r={6} />
              <Skeleton height={90} r={radius.md} style={{ marginTop: 12 }} />
            </>
          )}
        </View>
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
  // The moment's photos and videos, first one first. Swipe through them when there are several.
  const slides = [
    ...(m.media_url && m.media_type ? [{ key: m.media_path ?? 'cover', uri: m.media_url, type: m.media_type }] : []),
    ...extras.filter((x) => x.media_url).map((x) => ({ key: x.media_path, uri: x.media_url!, type: x.media_type })),
  ];
  const cover = slides[0] ?? null;
  // Photos come first: a big full-bleed photo with the title on it, and the story in a sheet below.
  const photoHero = cover?.type === 'photo';
  // A video gets a frame of its own shape (up to most of the screen), so there are no blank edges beside it.
  const videoH = videoShape ? Math.min(Math.round((screenW * videoShape.height) / videoShape.width), Math.round(screenH * 0.83)) + SHEET_OVERLAP : 0;
  const usualH = Math.round(screenH * (photoHero ? 0.62 : 0.5));
  const heroH = !cover ? 240 + insets.top : photoHero || slides.length > 1 ? Math.max(usualH, videoH) : videoH || usualH;
  const kicker = `${m.category}${child?.birthdate ? ` · ${ageLabel(child.birthdate, m.happened_on)} old` : ''}`;
  // The photo scrolls with the page (no drift or stretch: Gigi preferred it still).
  const heroMotion = {};
  const heartOn = () => {
    if (!m.hearted_by_me) toggleHeart();
  };
  // Double-tap goes on each photo, never around the whole pager: on iPhone a list inside a pressed button can't be swiped.
  const one = (x: (typeof slides)[number], i: number) =>
    x.type === 'video' ? (
      // No double-tap here: the video's own play controls need the touches.
      <VideoFrame key={x.key} videoKey={x.key} uri={x.uri} controls bottom={SHEET_OVERLAP} />
    ) : (
      <DoubleTapHeart key={x.key} onHeart={heartOn} style={StyleSheet.absoluteFill}>
        <Image source={{ uri: x.uri, cacheKey: x.key }} style={StyleSheet.absoluteFill} contentFit="cover" transition={250} accessibilityLabel={`Photo ${i + 1} of ${slides.length}: ${m.title}`} />
      </DoubleTapHeart>
    );
  const media =
    slides.length > 1 ? (
      <FlatList
        data={slides}
        keyExtractor={(x) => x.key}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        style={StyleSheet.absoluteFill}
        onMomentumScrollEnd={(e) => {
          const i = Math.round(e.nativeEvent.contentOffset.x / screenW);
          if (i !== slide) tick();
          setSlide(i);
        }}
        renderItem={({ item, index }) => <View style={{ width: screenW, height: heroH }}>{one(item, index)}</View>}
      />
    ) : cover ? (
      one(cover, 0)
    ) : (
      <DoubleTapHeart onHeart={heartOn} style={[StyleSheet.absoluteFill, { alignItems: 'center', justifyContent: 'center' }]}>
        <PhotoIcon size={64} />
      </DoubleTapHeart>
    );
  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: colors.cream }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Animated.ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ paddingBottom: insets.bottom + 32 }}
        scrollEventThrottle={16}
        onScroll={Animated.event([{ nativeEvent: { contentOffset: { y: scrollY } } }], { useNativeDriver: true })}
      >
        <Animated.View style={[s.hero, { backgroundColor: categoryColor(m.category).soft, height: heroH }, heroMotion]}>
          {Platform.OS === 'ios' ? (
            <Link.AppleZoomTarget>
              {/* collapsable={false} matters: the zoom keeps only its first native child, and without it React Native
                  merges this view away, leaving a video's blurred backdrop but not the video. */}
              <View collapsable={false} style={StyleSheet.absoluteFill}>{media}</View>
            </Link.AppleZoomTarget>
          ) : (
            <View style={StyleSheet.absoluteFill}>{media}</View>
          )}
          {photoHero ? (
            <>
              <LinearGradient
                pointerEvents="none"
                colors={['rgba(23,32,49,0.35)', 'rgba(23,32,49,0)', 'rgba(23,32,49,0)', 'rgba(23,32,49,0.7)']}
                locations={[0, 0.22, 0.5, 1]}
                style={StyleSheet.absoluteFill}
              />
              <View pointerEvents="none" style={s.heroCaption}>
                <Text style={s.heroKicker}>{kicker}</Text>
                <Text accessibilityRole="header" style={s.heroTitle} numberOfLines={3}>{m.title}</Text>
              </View>
            </>
          ) : null}
          {slides.length > 1 ? (
            <View pointerEvents="none" style={s.dots} accessibilityLabel={`Photo ${slide + 1} of ${slides.length}`}>
              {slides.map((x, i) => (
                <View key={x.key} style={[s.dotSmall, i === slide && s.dotOn]} />
              ))}
            </View>
          ) : null}
        </Animated.View>

        <View style={s.sheet}>
          <View style={s.grab} />
        <View style={{ paddingHorizontal: 20, paddingTop: 12, gap: 6 }}>
          {photoHero ? null : (
            <>
              <Text style={[s.kicker, { color: categoryColor(m.category).text }]}>{kicker}</Text>
              <Text accessibilityRole="header" style={s.title}>{m.title}</Text>
            </>
          )}
          <Text style={s.meta}>
            {formatDate(m.happened_on)} · added by {by}
            {m.audience === 'parents' ? ' · just parents can see this' : m.audience === 'some' ? ' · parents and chosen family can see this' : ''}
          </Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={m.hearted_by_me ? 'Remove your heart' : 'Give this a heart'}
            accessibilityState={{ selected: !!m.hearted_by_me }}
            onPress={toggleHeart}
            style={[s.heart, lift(mode)]}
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
                  style={[s.note, lift(mode)]}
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
        </View>
      </Animated.ScrollView>
      {back}
    </KeyboardAvoidingView>
  );
}

const useStyles = makeStyles((colors) => ({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, backgroundColor: colors.cream },
  hero: { alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  heroCaption: { position: 'absolute', left: 20, right: 20, bottom: 56, gap: 4 },
  dots: { position: 'absolute', bottom: 38, left: 0, right: 0, flexDirection: 'row', justifyContent: 'center', gap: 6 },
  dotSmall: { width: 6, height: 6, borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.5)' },
  dotOn: { width: 18, backgroundColor: '#FFFFFF' },
  heroKicker: { ...fonts.bodySemi, fontSize: 13, color: 'rgba(255,255,255,0.9)' },
  heroTitle: { ...fonts.display, fontSize: 34, lineHeight: 38, letterSpacing: -0.6, color: '#FFFFFF' },
  sheet: { marginTop: -SHEET_OVERLAP, paddingTop: 10, borderTopLeftRadius: 28, borderTopRightRadius: 28, backgroundColor: colors.cream },
  grab: { alignSelf: 'center', width: 36, height: 5, borderRadius: 3, backgroundColor: colors.line, marginBottom: 4 },
  back: {
    position: 'absolute',
    left: 16,
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(255,255,255,.92)',
    boxShadow: '0 4px 14px -4px rgba(23,32,49,0.35)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  kicker: { ...fonts.bodySemi, fontSize: 13, color: colors.sageDark },
  title: { ...fonts.display, fontSize: 30, color: colors.ink, lineHeight: 35, letterSpacing: -0.5 },
  meta: { ...fonts.body, fontSize: 13, color: colors.muted },
  section: { ...fonts.bodyBold, fontSize: 12, color: colors.muted, textTransform: 'uppercase', letterSpacing: 0.8, marginTop: 24 },
  heart: { flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-start', minHeight: 44, paddingHorizontal: 16, borderRadius: radius.pill, backgroundColor: colors.paper, marginTop: 8 },
  heartText: { ...fonts.bodyBold, fontSize: 14, color: colors.ink },
  note: { padding: 14, borderRadius: radius.md, backgroundColor: colors.paper },
  noteText: { ...fonts.body, fontSize: 14, color: colors.ink, lineHeight: 20 },
  compose: { flexDirection: 'row', alignItems: 'flex-end', gap: 8, marginTop: 12 },
  composeInput: { flex: 1, minHeight: 44, maxHeight: 120, paddingHorizontal: 14, paddingTop: 11, paddingBottom: 11, borderRadius: 22, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.paper, ...fonts.body, fontSize: 15, color: colors.ink },
  post: { height: 44, paddingHorizontal: 18, borderRadius: 22, backgroundColor: colors.sage, alignItems: 'center', justifyContent: 'center' },
  postText: { ...fonts.bodyBold, fontSize: 15, color: colors.onSage },
  story: { ...fonts.body, fontSize: 16, color: colors.ink, lineHeight: 25 },
  strip: { gap: 8, paddingHorizontal: 20, paddingTop: 12 },
  stripThumb: { width: 64, height: 64, borderRadius: radius.sm, overflow: 'hidden', borderWidth: 3, borderColor: 'transparent', backgroundColor: colors.sageSoft, alignItems: 'center', justifyContent: 'center' },
  stripVideo: { ...fonts.bodyBold, fontSize: 12, color: colors.ink },
  albumRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 6 },
  albumPill: { minHeight: 38, paddingHorizontal: 14, borderRadius: 19, backgroundColor: colors.paperWarm, justifyContent: 'center' },
  albumAdd: { backgroundColor: 'transparent', borderWidth: 2, borderStyle: 'dashed', borderColor: colors.sage },
  albumText: { ...fonts.bodyBold, fontSize: 14, color: colors.ink },
}));
