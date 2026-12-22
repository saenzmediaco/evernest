import { router, useFocusEffect } from 'expo-router';
import { ListSkeleton } from '../components/Skeleton';
import { useCallback, useMemo, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BackIcon } from '../components/Icons';
import { ErrorText } from '../components/ui';
import { useApp } from '../lib/AppContext';
import { canEdit, listMilestones, listRecaps, type Milestone, type Recap } from '../lib/data';
import { monthName } from '../lib/dates';
import { fonts, lift } from '../theme';
import { makeStyles, useTheme } from '../lib/ThemeContext';


/** One row per month that has moments: its recap if one exists, or a way to make it. */
export default function Recaps() {
  const s = useStyles();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const { child, userId } = useApp();
  const editor = canEdit(child?.role);
  const [moments, setMoments] = useState<Milestone[] | null>(null);
  const [recaps, setRecaps] = useState<Recap[]>([]);
  const [error, setError] = useState('');

  useFocusEffect(
    useCallback(() => {
      if (!child) return;
      listMilestones(child.id, userId ?? undefined)
        .then(setMoments)
        .catch((e) => setError(e instanceof Error ? e.message : String(e)));
      listRecaps(child.id)
        .then(setRecaps)
        .catch(() => setError('Recaps need a one-time database update (step 3). See the setup steps.'));
    }, [child, userId]),
  );

  const months = useMemo(() => {
    const counts = new Map<string, number>();
    for (const m of moments ?? []) counts.set(m.happened_on.slice(0, 7), (counts.get(m.happened_on.slice(0, 7)) ?? 0) + 1);
    for (const r of recaps) if (!counts.has(r.month.slice(0, 7))) counts.set(r.month.slice(0, 7), 0);
    return [...counts.entries()].sort((a, b) => (a[0] < b[0] ? 1 : -1));
  }, [moments, recaps]);
  const byMonth = useMemo(() => new Map(recaps.map((r) => [r.month.slice(0, 7), r])), [recaps]);

  if (!child) return null;

  return (
    <View style={{ flex: 1, backgroundColor: colors.cream }}>
      <ScrollView contentContainerStyle={{ padding: 18, paddingTop: insets.top + 8, paddingBottom: insets.bottom + 28, gap: 12 }}>
        <View style={s.top}>
          <Pressable accessibilityRole="button" accessibilityLabel="Back" onPress={() => router.back()} style={s.back}>
            <BackIcon />
          </Pressable>
          <Text accessibilityRole="header" style={s.h1}>Monthly recaps</Text>
        </View>
        <Text style={s.hint}>
          {editor
            ? 'A short story of each month, written from your moments. You can edit it, share it with family and save it as a PDF.'
            : 'Month-by-month stories the parents have shared with you.'}
        </Text>
        <ErrorText>{error}</ErrorText>
        {moments === null && !error ? <View style={{ marginTop: 30 }}><ListSkeleton /></View> : null}
        {moments?.length === 0 ? <Text style={[s.hint, { textAlign: 'center', marginTop: 20 }]}>Add a few moments and the first recap will be ready to make.</Text> : null}
        {months.map(([ym, count]) => {
          const r = byMonth.get(ym);
          if (!r && !editor) return null;
          return (
            <Pressable
              key={ym}
              accessibilityRole="button"
              onPress={() => router.push({ pathname: '/recap/[month]', params: { month: ym } })}
              style={({ pressed }) => [s.card, r && s.cardDone, pressed && { opacity: 0.85 }]}
            >
              <View style={{ flex: 1, gap: 2 }}>
                <Text style={s.month}>{monthName(ym)}</Text>
                <Text style={s.title} numberOfLines={1}>{r ? r.title : `${count} ${count === 1 ? 'moment' : 'moments'}`}</Text>
                {r && editor ? <Text style={s.hint}>{r.shared_with_family ? 'Shared with family' : 'Only parents can see it'}</Text> : null}
              </View>
              <Text style={[s.action, !r && { color: colors.sage }]}>{r ? 'Open' : 'Make recap'}</Text>
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
}

const useStyles = makeStyles((colors, mode) => ({
  top: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  back: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.paperWarm, alignItems: 'center', justifyContent: 'center' },
  h1: { ...fonts.display, fontSize: 28, color: colors.ink },
  hint: { ...fonts.body, fontSize: 13, color: colors.muted, lineHeight: 19 },
  card: { ...lift(mode), flexDirection: 'row', alignItems: 'center', gap: 12, padding: 16, borderRadius: 22, backgroundColor: colors.paper, borderWidth: 2, borderStyle: 'dashed', borderColor: colors.line },
  cardDone: { borderStyle: 'solid', borderColor: colors.sageSoft },
  month: { ...fonts.bodyBold, fontSize: 12, color: colors.sageDark, textTransform: 'uppercase', letterSpacing: 0.5 },
  title: { ...fonts.heading, fontSize: 18, color: colors.ink },
  action: { ...fonts.bodyBold, fontSize: 14, color: colors.ink },
}));
