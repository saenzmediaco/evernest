import { Image } from 'expo-image';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useVideoPlayer, VideoView } from 'expo-video';
import { useCallback, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BackIcon, PhotoIcon } from '../../components/Icons';
import { ErrorText, SecondaryButton } from '../../components/ui';
import { useApp } from '../../lib/AppContext';
import { deleteMilestone, getMilestone, type Milestone } from '../../lib/data';
import { ageLabel, formatDate } from '../../lib/dates';
import { colors, fonts, toneFor } from '../../theme';

export default function MilestoneDetail() {
  const insets = useSafeAreaInsets();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { child, session } = useApp();
  const [m, setM] = useState<Milestone | null | undefined>(undefined);
  const [error, setError] = useState('');

  useFocusEffect(
    useCallback(() => {
      getMilestone(id)
        .then(setM)
        .catch((e) => setError(e instanceof Error ? e.message : String(e)));
    }, [id]),
  );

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

  const by = m.created_by && m.created_by === session?.user.id ? 'you' : 'family';
  return (
    <View style={{ flex: 1, backgroundColor: colors.cream }}>
      <ScrollView contentContainerStyle={{ paddingBottom: insets.bottom + 32 }}>
        <View style={[s.hero, { backgroundColor: toneFor(m.id), height: 340 + insets.top }]}>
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
          <Text style={s.kicker}>
            {m.category}
            {child?.birthdate ? ` · ${ageLabel(child.birthdate, m.happened_on)} old` : ''}
          </Text>
          <Text accessibilityRole="header" style={s.title}>{m.title}</Text>
          <Text style={s.meta}>
            {formatDate(m.happened_on)} · added by {by}
          </Text>

          <Text style={s.section}>The story</Text>
          <Text style={s.story}>{m.story || 'No story yet. Tap Edit to add one.'}</Text>

          <ErrorText>{error}</ErrorText>
          <View style={{ flexDirection: 'row', gap: 10, marginTop: 24 }}>
            <SecondaryButton label="Edit" onPress={() => router.push({ pathname: '/add', params: { id: m.id } })} style={{ flex: 1 }} />
            <SecondaryButton label="Delete" onPress={confirmDelete} color={colors.danger} style={{ flex: 1 }} />
          </View>
        </View>
      </ScrollView>
      {back}
    </View>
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
  story: { fontFamily: fonts.body, fontSize: 16, color: colors.ink, lineHeight: 25 },
});
