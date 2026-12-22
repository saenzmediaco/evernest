import { ScreenIn } from '../components/Motion';
import { router, useFocusEffect } from 'expo-router';
import { EmptyState } from '../components/EmptyState';
import { canEdit } from '../lib/data';
import { MomentGridSkeleton } from '../components/Skeleton';
import { useCallback, useMemo, useState } from 'react';
import { Pressable, ScrollView, Text, useWindowDimensions, View } from 'react-native';
import { MediaThumb } from '../components/MediaThumb';
import { openViewer } from '../lib/viewer';
import { tick } from '../lib/haptics';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BottomBar, useBottomBarSpace } from '../components/BottomBar';
import { PhotoCard } from '../components/PhotoCard';
import { ErrorText } from '../components/ui';
import { useApp } from '../lib/AppContext';
import { listMilestones, type Milestone } from '../lib/data';
import { formatDate, monthsBetween } from '../lib/dates';
import { fonts } from '../theme';
import { makeStyles, useTheme } from '../lib/ThemeContext';

const CHAPTER_WORDS = ['one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];

function chapterTitle(index: number, name: string): string {
  if (index === 0) return `${name}’s first year`;
  const ordinal = ['second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth', 'ninth', 'tenth'][index - 1] ?? `year ${index + 1}`;
  return `${name}’s ${ordinal} year`;
}

/** The milestones as a scrapbook: polaroids in time order, one chapter per year of age. */
export default function Scrapbook() {
  const s = useStyles();
  const { colors, categoryColor } = useTheme();
  const insets = useSafeAreaInsets();
  const barSpace = useBottomBarSpace();
  const { child, userId } = useApp();
  const [items, setItems] = useState<Milestone[] | null>(null);
  const [error, setError] = useState('');
  // Grid: every moment as small squares, three across, newest first. Chapters: the scrapbook by year.
  const [view, setView] = useState<'grid' | 'chapters'>('chapters');
  const { width } = useWindowDimensions();
  const cell = Math.floor((width - 4) / 3);
  const newest = useMemo(() => [...(items ?? [])].sort((a, b) => (a.happened_on < b.happened_on ? 1 : -1)), [items]);

  useFocusEffect(
    useCallback(() => {
      if (!child) return;
      listMilestones(child.id, userId ?? undefined)
        .then(setItems)
        .catch((e) => setError(e instanceof Error ? e.message : String(e)));
    }, [child, userId]),
  );

  const chapters = useMemo(() => {
    const sorted = [...(items ?? [])].sort((a, b) => (a.happened_on < b.happened_on ? -1 : 1));
    const groups = new Map<number, Milestone[]>();
    for (const m of sorted) {
      const year = child?.birthdate ? Math.max(0, Math.floor(monthsBetween(child.birthdate, m.happened_on) / 12)) : 0;
      groups.set(year, [...(groups.get(year) ?? []), m]);
    }
    return [...groups.entries()].sort((a, b) => a[0] - b[0]);
  }, [items, child]);

  if (!child) return null;

  return (
    <View style={{ flex: 1, backgroundColor: colors.cream }}>
      <ScreenIn>
      <ScrollView contentContainerStyle={{ padding: 20, paddingTop: insets.top + 20, paddingBottom: barSpace }}>
        <Text accessibilityRole="header" style={s.pageTitle}>Memories</Text>
        {/* Albums, letters and recaps on their own row under the title */}
        <View>
          <View style={{ flexDirection: 'row', gap: 8, marginTop: 14 }}>
            <Pressable accessibilityRole="button" onPress={() => router.push('/albums')} style={s.recapPill}>
              <Text style={s.recapText}>Albums</Text>
            </Pressable>
            <Pressable accessibilityRole="button" onPress={() => router.push('/letters')} style={s.recapPill}>
              <Text style={s.recapText}>Letters</Text>
            </Pressable>
            <Pressable accessibilityRole="button" onPress={() => router.push('/recaps')} style={s.recapPill}>
              <Text style={s.recapText}>Recaps</Text>
            </Pressable>
          </View>
        </View>
        {items?.length ? (
          <View style={s.segment} accessibilityRole="tablist">
            {(['chapters', 'grid'] as const).map((v) => (
              <Pressable
                key={v}
                accessibilityRole="tab"
                accessibilityState={{ selected: view === v }}
                onPress={() => {
                  if (view !== v) tick();
                  setView(v);
                }}
                style={[s.segmentItem, view === v && s.segmentOn]}
              >
                <Text style={[s.segmentText, view === v && s.segmentTextOn]}>{v === 'grid' ? 'Grid' : 'Chapters'}</Text>
              </Pressable>
            ))}
          </View>
        ) : null}
        <ErrorText>{error}</ErrorText>
        {view === 'grid' && newest.length ? (
          <View style={[s.photoGrid, { marginHorizontal: -20 }]}>
            {newest.map((m, i) => (
              <Pressable
                key={m.id}
                accessibilityRole="button"
                accessibilityLabel={`${m.title}, ${formatDate(m.happened_on)}${m.media_type === 'video' ? ', video' : ''}`}
                onPress={() => openViewer(newest, i)}
                style={({ pressed }) => [{ width: cell, height: cell }, pressed && { opacity: 0.85 }]}
              >
                <MediaThumb m={m} style={{ width: '100%', height: '100%' }} iconSize={22} />
              </Pressable>
            ))}
          </View>
        ) : null}
        {items === null && !error ? <View style={{ marginTop: 40 }}><MomentGridSkeleton /></View> : null}
        {items?.length === 0 ? (
          <EmptyState
            art="book"
            title={`${child.name}’s memories`}
            text="The first page is waiting for its first memory."
            action={canEdit(child.role) ? 'Add a moment' : undefined}
            onAction={() => router.push('/add')}
          />
        ) : null}
        {view === 'chapters' && chapters.map(([year, list], ci) => (
          <View key={year} style={{ marginTop: ci === 0 ? 4 : 36 }}>
            <Text accessibilityRole="header" style={s.h1}>
              {child.birthdate ? chapterTitle(year, child.name) : `${child.name}’s scrapbook`}
            </Text>
            <Text style={s.hand}>Chapter {CHAPTER_WORDS[year] ?? year + 1}</Text>
            <View style={s.grid}>
              {list.map((m) => {
                const cc = categoryColor(m.category);
                return (
                  <PhotoCard
                    key={m.id}
                    m={m}
                    label={m.category}
                    labelColor={cc.fill}
                    labelText={cc.onFill}
                    titleSize={14}
                    style={s.tile}
                    accessibilityLabel={`${m.title}, ${formatDate(m.happened_on)}`}
                    onPress={() => openViewer(list, list.indexOf(m))}
                  />
                );
              })}
            </View>
          </View>
        ))}
      </ScrollView>
      </ScreenIn>
      <BottomBar active="scrapbook" />
    </View>
  );
}

const useStyles = makeStyles((colors) => ({
  pageTitle: { ...fonts.display, fontSize: 32, letterSpacing: -0.6, color: colors.ink },
  segment: { flexDirection: 'row', alignSelf: 'flex-start', padding: 3, borderRadius: 20, backgroundColor: colors.paperWarm, marginTop: 14, marginBottom: 14 },
  segmentItem: { minHeight: 34, paddingHorizontal: 16, borderRadius: 17, justifyContent: 'center' },
  segmentOn: { backgroundColor: colors.paper, boxShadow: '0 1px 3px rgba(41,54,77,0.12)' },
  segmentText: { ...fonts.bodySemi, fontSize: 14, color: colors.muted },
  segmentTextOn: { ...fonts.bodyBold, color: colors.ink },
  photoGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 2 },
  recapPill: { minHeight: 36, paddingHorizontal: 14, borderRadius: 18, backgroundColor: colors.paper, justifyContent: 'center' },
  recapText: { ...fonts.bodyBold, fontSize: 13.5, color: colors.ink },
  small: { ...fonts.body, fontSize: 13, color: colors.muted },
  h1: { ...fonts.display, fontSize: 22, letterSpacing: -0.3, color: colors.ink, lineHeight: 28 },
  hand: { ...fonts.bodyBold, fontSize: 11.5, letterSpacing: 0.4, color: colors.sageDark, marginBottom: 12, marginTop: 2, textTransform: 'uppercase' },
  // alignItems flex-start: with the default stretch, Yoga gives aspect-ratio tiles zero height in a wrapping row.
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'flex-start', rowGap: 10 },
  tile: { width: '48.4%', aspectRatio: 0.85, borderRadius: 20 },
}));
