import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { useVideoPlayer, VideoView } from 'expo-video';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Animated, FlatList, Pressable, StyleSheet, Text, useWindowDimensions, View, type ListViewToken } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { DoubleTapHeart } from '../components/DoubleTapHeart';
import { HeartIcon, PhotoIcon } from '../components/Icons';
import { useApp } from '../lib/AppContext';
import { listChildExtraMedia, setHeart, type ExtraMedia, type Milestone } from '../lib/data';
import { ageLabel, formatDate } from '../lib/dates';
import { tap, tick } from '../lib/haptics';
import { useTheme } from '../lib/ThemeContext';
import { viewerList } from '../lib/viewer';
import { useSwipeDown } from '../lib/useSwipeDown';
import { fonts } from '../theme';

const INK = '#111824';

/** One screen of the viewer: a single photo or video of a moment (or the moment itself when it has none). */
type Page = { key: string; m: Milestone; path: string | null; uri: string | null; type: Milestone['media_type']; n: number; of: number };

function pagesOf(m: Milestone, extras: ExtraMedia[]): Page[] {
  const files = [
    ...(m.media_url && m.media_type ? [{ path: m.media_path, uri: m.media_url, type: m.media_type }] : []),
    ...extras.filter((x) => x.media_url).map((x) => ({ path: x.media_path, uri: x.media_url!, type: x.media_type })),
  ];
  if (!files.length) return [{ key: m.id, m, path: null, uri: null, type: null, n: 1, of: 1 }];
  return files.map((f, i) => ({ key: `${m.id}-${i}`, m, ...f, n: i + 1, of: files.length }));
}

/** Full-screen moments: swipe left and right between them, double-tap a photo to give it a heart. */
export default function Viewer() {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const { child, userId } = useApp();
  const { categoryColor } = useTheme();
  const [{ moments, start }] = useState(viewerList);
  // Moments with more than one photo or video get a screen for each. Loaded before the list shows, so nothing shifts under your finger.
  const extrasFrom = moments.find((m) => (m.extra_count ?? 0) > 0)?.child_id ?? null;
  const [extras, setExtras] = useState<ExtraMedia[] | null>(extrasFrom ? null : []);
  useEffect(() => {
    if (!extrasFrom) return;
    let active = true;
    listChildExtraMedia(extrasFrom)
      .catch(() => [] as ExtraMedia[])
      .then((x) => active && setExtras(x));
    return () => {
      active = false;
    };
  }, [extrasFrom]);
  const pages = useMemo(() => {
    const byMoment = new Map<string, ExtraMedia[]>();
    for (const x of extras ?? []) byMoment.set(x.milestone_id, [...(byMoment.get(x.milestone_id) ?? []), x]);
    return moments.flatMap((m) => pagesOf(m, byMoment.get(m.id) ?? []));
  }, [moments, extras]);
  const first = Math.max(0, pages.findIndex((p) => p.m.id === moments[start]?.id));
  // Which screen is showing; null until the first swipe settles.
  const [seen, setSeen] = useState<number | null>(null);
  const index = seen ?? first;
  // Hearts change here first, so the screen answers at once; the database catches up.
  const [hearts, setHearts] = useState<Record<string, { on: boolean; count: number }>>({});

  // Pull down to close, like every full-screen picture in the app.
  const swipe = useSwipeDown(() => router.back());

  const heartOf = (m: Milestone) => hearts[m.id] ?? { on: !!m.hearted_by_me, count: m.heart_count ?? 0 };

  async function give(m: Milestone, on: boolean) {
    if (!userId) return;
    const was = heartOf(m);
    if (was.on === on) return;
    setHearts((h) => ({ ...h, [m.id]: { on, count: was.count + (on ? 1 : -1) } }));
    try {
      await setHeart(m.id, userId, on);
    } catch {
      setHearts((h) => ({ ...h, [m.id]: was }));
    }
  }

  const onViewable = useCallback(({ viewableItems }: { viewableItems: ListViewToken[] }) => {
    const i = viewableItems[0]?.index;
    if (typeof i === 'number') {
      setSeen((old) => {
        if (old !== null && old !== i) tick();
        return i;
      });
    }
  }, []);

  if (!moments.length) {
    return (
      <View style={[s.page, { width, height, alignItems: 'center', justifyContent: 'center' }]}>
        <Text style={s.title}>Nothing to show</Text>
        <Pressable accessibilityRole="button" onPress={() => router.back()} style={[s.close, { position: 'relative', marginTop: 20 }]}>
          <Text style={s.closeText}>Close</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <Animated.View
      {...swipe.panHandlers}
      accessibilityActions={[{ name: 'escape', label: 'Close' }]}
      onAccessibilityEscape={() => router.back()}
      style={[{ flex: 1, backgroundColor: INK }, swipe.style]}
    >
      {extras === null ? (
        <View style={[StyleSheet.absoluteFill, { alignItems: 'center', justifyContent: 'center' }]}>
          <ActivityIndicator color="#FFFFFF" />
        </View>
      ) : (
      <FlatList
        data={pages}
        keyExtractor={(p) => p.key}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        initialScrollIndex={first}
        getItemLayout={(_, i) => ({ length: width, offset: width * i, index: i })}
        onViewableItemsChanged={onViewable}
        viewabilityConfig={{ itemVisiblePercentThreshold: 60 }}
        windowSize={3}
        renderItem={({ item: p, index: i }) => {
          const m = p.m;
          const h = heartOf(m);
          const cc = categoryColor(m.category);
          return (
            <View style={[s.page, { width, height }]}>
              <DoubleTapHeart onHeart={() => give(m, true)} style={StyleSheet.absoluteFill} accessibilityLabel={`${m.title}. ${formatDate(m.happened_on)}`}>
                {p.type === 'video' && p.uri ? (
                  i === index ? <ViewerVideo uri={p.uri} /> : null
                ) : p.type === 'photo' && p.uri ? (
                  <Image source={{ uri: p.uri, cacheKey: p.path ?? undefined }} style={StyleSheet.absoluteFill} contentFit="cover" transition={200} />
                ) : (
                  <View style={[StyleSheet.absoluteFill, { backgroundColor: cc.soft, alignItems: 'center', justifyContent: 'center' }]}>
                    <PhotoIcon size={72} />
                  </View>
                )}
              </DoubleTapHeart>
              <LinearGradient pointerEvents="none" colors={['rgba(17,24,36,0.55)', 'rgba(17,24,36,0)']} style={[s.fadeTop, { height: insets.top + 90 }]} />
              <LinearGradient pointerEvents="none" colors={['rgba(17,24,36,0)', 'rgba(17,24,36,0.82)']} style={[s.fadeBottom, { height: 320 + insets.bottom }]} />
              <View pointerEvents="box-none" style={[s.caption, { bottom: insets.bottom + 22 }]}>
                <View style={s.kickerRow}>
                  <View style={[s.dot, { backgroundColor: cc.fill }]} />
                  <Text style={s.kicker}>
                    {m.category} · {formatDate(m.happened_on)}
                    {child?.birthdate ? ` · ${ageLabel(child.birthdate, m.happened_on)} old` : ''}
                    {p.of > 1 ? ` · ${p.n} of ${p.of}` : ''}
                  </Text>
                </View>
                <Text accessibilityRole="header" style={s.title} numberOfLines={3}>{m.title}</Text>
                {m.story ? <Text style={s.story} numberOfLines={3}>{m.story}</Text> : null}
                <View style={s.actions}>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={h.on ? 'Remove your heart' : 'Give this a heart'}
                    accessibilityState={{ selected: h.on }}
                    onPress={() => {
                      tap();
                      give(m, !h.on);
                    }}
                    style={s.action}
                  >
                    <HeartIcon size={22} filled={h.on} color={h.on ? '#F06455' : '#FFFFFF'} />
                    <Text style={s.actionText}>{h.count ? h.count : 'Heart'}</Text>
                  </Pressable>
                  <Pressable
                    accessibilityRole="button"
                    onPress={() => router.push({ pathname: '/milestone/[id]', params: { id: m.id } })}
                    style={[s.action, s.open]}
                  >
                    <Text style={[s.actionText, { color: INK }]}>{m.note_count ? `Story and ${m.note_count} ${m.note_count === 1 ? 'note' : 'notes'}` : 'See the story'}</Text>
                  </Pressable>
                </View>
              </View>
            </View>
          );
        }}
      />
      )}
      {/* A small handle at the top: pull down anywhere to close */}
      <View pointerEvents="none" style={[s.handle, { top: insets.top + 6 }]} />
    </Animated.View>
  );
}

function ViewerVideo({ uri }: { uri: string }) {
  const player = useVideoPlayer(uri, (p) => {
    p.loop = true;
    p.play();
  });
  return <VideoView player={player} style={StyleSheet.absoluteFill} contentFit="contain" nativeControls={false} />;
}

const s = StyleSheet.create({
  page: { backgroundColor: INK, overflow: 'hidden' },
  fadeTop: { position: 'absolute', top: 0, left: 0, right: 0 },
  fadeBottom: { position: 'absolute', bottom: 0, left: 0, right: 0 },
  caption: { position: 'absolute', left: 20, right: 20, gap: 6 },
  kickerRow: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  kicker: { ...fonts.bodySemi, fontSize: 13, color: 'rgba(255,255,255,0.88)', flexShrink: 1 },
  title: { ...fonts.display, fontSize: 30, lineHeight: 34, letterSpacing: -0.5, color: '#FFFFFF' },
  story: { ...fonts.body, fontSize: 15, lineHeight: 21, color: 'rgba(255,255,255,0.9)' },
  actions: { flexDirection: 'row', gap: 10, marginTop: 10 },
  action: { flexDirection: 'row', alignItems: 'center', gap: 7, minHeight: 44, paddingHorizontal: 16, borderRadius: 22, backgroundColor: 'rgba(255,255,255,0.16)' },
  open: { backgroundColor: '#FFFFFF' },
  actionText: { ...fonts.bodyBold, fontSize: 15, color: '#FFFFFF' },
  handle: { position: 'absolute', alignSelf: 'center', width: 40, height: 5, borderRadius: 3, backgroundColor: 'rgba(255,255,255,0.7)' },
  close: { minHeight: 40, paddingHorizontal: 16, borderRadius: 20, backgroundColor: 'rgba(17,24,36,0.45)', justifyContent: 'center' },
  closeText: { ...fonts.bodyBold, fontSize: 15, color: '#FFFFFF' },
});
