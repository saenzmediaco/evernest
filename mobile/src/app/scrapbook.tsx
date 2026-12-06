import { router, useFocusEffect } from 'expo-router';
import { MomentGridSkeleton } from '../components/Skeleton';
import { useCallback, useMemo, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BottomBar, useBottomBarSpace } from '../components/BottomBar';
import { PhotoCard } from '../components/PhotoCard';
import { ErrorText } from '../components/ui';
import { useApp } from '../lib/AppContext';
import { Illustration } from '../components/Illustration';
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
      <ScrollView contentContainerStyle={{ padding: 20, paddingTop: insets.top + 20, paddingBottom: barSpace }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <Text accessibilityRole="header" style={s.pageTitle}>Memories</Text>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <Pressable accessibilityRole="button" onPress={() => router.push('/letters')} style={s.recapPill}>
              <Text style={s.recapText}>Letters</Text>
            </Pressable>
            <Pressable accessibilityRole="button" onPress={() => router.push('/recaps')} style={s.recapPill}>
              <Text style={s.recapText}>Recaps</Text>
            </Pressable>
          </View>
        </View>
        <ErrorText>{error}</ErrorText>
        {items === null && !error ? <View style={{ marginTop: 40 }}><MomentGridSkeleton /></View> : null}
        {items?.length === 0 ? (
          <View style={{ marginTop: 12, gap: 8 }}>
            <Illustration name="book" size={120} tinted={false} />
            <Text accessibilityRole="header" style={s.h1}>{child.name}’s memories</Text>
            <Text style={s.hand}>The first page is waiting for its first memory.</Text>
          </View>
        ) : null}
        {chapters.map(([year, list], ci) => (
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
                    onPress={() => router.push({ pathname: '/milestone/[id]', params: { id: m.id } })}
                  />
                );
              })}
            </View>
          </View>
        ))}
      </ScrollView>
      <BottomBar active="scrapbook" />
    </View>
  );
}

const useStyles = makeStyles((colors) => ({
  pageTitle: { ...fonts.display, fontSize: 32, letterSpacing: -0.6, color: colors.ink },
  recapPill: { minHeight: 36, paddingHorizontal: 14, borderRadius: 18, backgroundColor: colors.paper, justifyContent: 'center' },
  recapText: { ...fonts.bodyBold, fontSize: 13.5, color: colors.ink },
  small: { ...fonts.body, fontSize: 13, color: colors.muted },
  h1: { ...fonts.display, fontSize: 22, letterSpacing: -0.3, color: colors.ink, lineHeight: 28 },
  hand: { ...fonts.bodyBold, fontSize: 11.5, letterSpacing: 0.4, color: '#F06455', marginBottom: 12, marginTop: 2, textTransform: 'uppercase' },
  // alignItems flex-start: with the default stretch, Yoga gives aspect-ratio tiles zero height in a wrapping row.
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'flex-start', rowGap: 10 },
  tile: { width: '48.4%', aspectRatio: 0.85, borderRadius: 20 },
}));
