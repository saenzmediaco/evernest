import { router, useFocusEffect } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BottomBar, useBottomBarSpace } from '../components/BottomBar';
import { MediaThumb } from '../components/MediaThumb';
import { ErrorText } from '../components/ui';
import { useApp } from '../lib/AppContext';
import { listMilestones, type Milestone } from '../lib/data';
import { formatDate, monthsBetween } from '../lib/dates';
import { fonts } from '../theme';
import { makeStyles, useTheme } from '../lib/ThemeContext';

const TILTS = [-3, 2.5, 1.5, -2, -1, 3];
const CHAPTER_WORDS = ['one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];

function chapterTitle(index: number, name: string): string {
  if (index === 0) return `${name}’s first year`;
  const ordinal = ['second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth', 'ninth', 'tenth'][index - 1] ?? `year ${index + 1}`;
  return `${name}’s ${ordinal} year`;
}

/** The milestones as a scrapbook: polaroids in time order, one chapter per year of age. */
export default function Scrapbook() {
  const s = useStyles();
  const { colors } = useTheme();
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
    <View style={{ flex: 1, backgroundColor: colors.paperWarm }}>
      <ScrollView contentContainerStyle={{ padding: 20, paddingTop: insets.top + 20, paddingBottom: barSpace }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <Text style={s.small}>Memories</Text>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <Pressable accessibilityRole="button" onPress={() => router.push('/letters')} style={[s.recapPill, { backgroundColor: colors.paperWarm }]}>
              <Text style={[s.recapText, { color: colors.ink }]}>💌 Letters</Text>
            </Pressable>
            <Pressable accessibilityRole="button" onPress={() => router.push('/recaps')} style={s.recapPill}>
              <Text style={s.recapText}>Monthly recaps</Text>
            </Pressable>
          </View>
        </View>
        <ErrorText>{error}</ErrorText>
        {items === null && !error ? <ActivityIndicator color={colors.sage} style={{ marginTop: 40 }} /> : null}
        {items?.length === 0 ? (
          <View style={{ marginTop: 12, gap: 8 }}>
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
              {list.map((m, i) => (
                <Pressable
                  key={m.id}
                  accessibilityRole="button"
                  accessibilityLabel={`${m.title}, ${formatDate(m.happened_on)}`}
                  onPress={() => router.push({ pathname: '/milestone/[id]', params: { id: m.id } })}
                  style={[s.polaroid, { transform: [{ rotate: `${TILTS[i % TILTS.length]}deg` }] }]}
                >
                  <View style={s.tape} />
                  <MediaThumb m={m} style={{ height: 132 }} iconSize={26} />
                  <Text style={s.caption} numberOfLines={2}>{m.title}</Text>
                  <Text style={s.date}>{formatDate(m.happened_on)}</Text>
                </Pressable>
              ))}
            </View>
          </View>
        ))}
      </ScrollView>
      <BottomBar active="scrapbook" />
    </View>
  );
}

const useStyles = makeStyles((colors) => ({
  recapPill: { minHeight: 40, paddingHorizontal: 16, borderRadius: 20, backgroundColor: colors.sage, justifyContent: 'center' },
  recapText: { fontFamily: fonts.bodyBold, fontSize: 14, color: colors.onSage },
  small: { fontFamily: fonts.body, fontSize: 13, color: colors.muted },
  h1: { fontFamily: fonts.display, fontSize: 26, color: colors.ink, lineHeight: 32 },
  hand: { fontFamily: fonts.hand, fontSize: 20, color: colors.sage, marginBottom: 18 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 26 },
  polaroid: {
    width: '47%',
    padding: 8,
    paddingBottom: 10,
    backgroundColor: colors.paper,
    borderRadius: 18,
    shadowColor: '#3B3530',
    shadowOpacity: 0.14,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
    elevation: 3,
  },
  tape: {
    position: 'absolute',
    top: -9,
    left: '50%',
    marginLeft: -26,
    width: 52,
    height: 18,
    borderRadius: 6,
    backgroundColor: 'rgba(243,210,122,.75)',
    transform: [{ rotate: '-4deg' }],
    zIndex: 2,
  },
  caption: { fontFamily: fonts.hand, fontSize: 21, lineHeight: 23, color: colors.ink, textAlign: 'center', marginTop: 8 },
  date: { fontFamily: fonts.body, fontSize: 11, color: colors.muted, textAlign: 'center', marginTop: 2 },
}));
