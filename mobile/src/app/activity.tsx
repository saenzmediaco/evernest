import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BackIcon, HeartIcon, PenIcon } from '../components/Icons';
import { ListSkeleton } from '../components/Skeleton';
import { ErrorText } from '../components/ui';
import { useApp } from '../lib/AppContext';
import { listActivity, type ActivityItem } from '../lib/data';
import { timeAgo } from '../lib/dates';
import { lastSeen, markSeen } from '../lib/seen';
import { makeStyles, useTheme } from '../lib/ThemeContext';
import { fonts, lift, radius } from '../theme';

const TONES = ['#F06455', '#36A99A', '#536ACB', '#FFBE45', '#E9A18C'];

function toneFor(id: string) {
  let h = 0;
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) | 0;
  return TONES[Math.abs(h) % TONES.length];
}

/** For parents: who in the family loved or wrote on which moment, newest first. */
export default function Activity() {
  const s = useStyles();
  const { colors, mode } = useTheme();
  const insets = useSafeAreaInsets();
  const { child, userId } = useApp();
  const [items, setItems] = useState<ActivityItem[] | null>(null);
  const [seenAt, setSeenAt] = useState<string | null>(null);
  const [error, setError] = useState('');

  useFocusEffect(
    useCallback(() => {
      if (!child) return;
      lastSeen('activity', child.id).then(setSeenAt);
      listActivity(child.id, userId ?? undefined)
        .then((list) => {
          setItems(list);
          markSeen('activity', child.id);
        })
        .catch((e) => setError(e instanceof Error ? e.message : 'Could not load activity.'));
    }, [child, userId]),
  );

  if (!child) return null;
  const isNew = (a: ActivityItem) => !seenAt || a.created_at > seenAt;
  const fresh = (items ?? []).filter(isNew);
  const earlier = (items ?? []).filter((a) => !isNew(a));

  const row = (a: ActivityItem) => (
    <Pressable
      key={a.key}
      accessibilityRole="button"
      accessibilityLabel={`${a.name} ${a.kind === 'heart' ? 'loved' : 'wrote on'} ${a.title}${a.body ? `: ${a.body}` : ''}. ${timeAgo(a.created_at)}`}
      onPress={() => router.push({ pathname: '/milestone/[id]', params: { id: a.milestone_id } })}
      style={({ pressed }) => [s.row, lift(mode), pressed && { opacity: 0.85 }]}
    >
      <View style={[s.avatar, { backgroundColor: toneFor(a.user_id) }]}>
        <Text style={s.initial}>{a.name.trim().charAt(0).toUpperCase() || 'F'}</Text>
        <View style={[s.badge, { backgroundColor: colors.paper }]}>
          {a.kind === 'heart' ? <HeartIcon size={12} filled /> : <PenIcon size={11} color={colors.ink} />}
        </View>
      </View>
      <View style={{ flex: 1, gap: 2 }}>
        <Text style={s.text}>
          <Text style={s.bold}>{a.name}</Text>
          {a.kind === 'heart' ? ' loved ' : ' wrote on '}
          <Text style={s.bold}>{a.title}</Text>
        </Text>
        {a.body ? <Text style={s.body} numberOfLines={2}>“{a.body}”</Text> : null}
      </View>
      <Text style={s.time}>{timeAgo(a.created_at)}</Text>
    </Pressable>
  );

  return (
    <View style={{ flex: 1, backgroundColor: colors.cream }}>
      <ScrollView contentContainerStyle={{ padding: 20, paddingTop: insets.top + 12, paddingBottom: insets.bottom + 32, gap: 10 }}>
        <Pressable accessibilityRole="button" accessibilityLabel="Back" onPress={() => router.back()} style={s.back}>
          <BackIcon />
        </Pressable>
        <Text accessibilityRole="header" style={s.h1}>Activity</Text>
        <Text style={s.sub}>Hearts and notes from family on {child.name}’s moments.</Text>
        <ErrorText>{error}</ErrorText>
        {items === null && !error ? <View style={{ marginTop: 12 }}><ListSkeleton rows={6} thumb={44} /></View> : null}
        {items?.length === 0 ? (
          <View style={[s.empty, lift(mode)]}>
            <Text style={s.emptyTitle}>Nothing yet</Text>
            <Text style={s.body}>When family heart a moment or leave a note, you’ll see it here.</Text>
          </View>
        ) : null}
        {fresh.length ? <Text style={s.section}>New</Text> : null}
        {fresh.map(row)}
        {earlier.length ? <Text style={s.section}>Earlier</Text> : null}
        {earlier.map(row)}
      </ScrollView>
    </View>
  );
}

const useStyles = makeStyles((colors) => ({
  back: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.paper, alignItems: 'center', justifyContent: 'center' },
  h1: { ...fonts.display, fontSize: 32, letterSpacing: -0.6, color: colors.ink, marginTop: 8 },
  sub: { ...fonts.body, fontSize: 15, color: colors.muted, marginBottom: 6 },
  section: { ...fonts.bodyBold, fontSize: 12, letterSpacing: 0.8, textTransform: 'uppercase', color: colors.muted, marginTop: 12 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, borderRadius: radius.md, backgroundColor: colors.paper },
  avatar: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  initial: { ...fonts.display, fontSize: 18, color: '#FFFFFF' },
  badge: { position: 'absolute', right: -3, bottom: -3, width: 20, height: 20, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  text: { ...fonts.body, fontSize: 15, lineHeight: 20, color: colors.ink },
  bold: { ...fonts.bodyBold },
  body: { ...fonts.body, fontSize: 13.5, lineHeight: 19, color: colors.muted },
  time: { ...fonts.bodySemi, fontSize: 12, color: colors.muted, alignSelf: 'flex-start', marginTop: 2 },
  empty: { padding: 20, gap: 6, borderRadius: radius.lg, backgroundColor: colors.paper },
  emptyTitle: { ...fonts.display, fontSize: 20, color: colors.ink },
}));
