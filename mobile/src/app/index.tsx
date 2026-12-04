import { router, useFocusEffect } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { ActionSheetIOS, ActivityIndicator, Alert, FlatList, Platform, Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BottomBar } from '../components/BottomBar';
import { MediaThumb } from '../components/MediaThumb';
import { ChevronDown, HeartIcon } from '../components/Icons';
import { Chip, ErrorText, PrimaryButton } from '../components/ui';
import { useApp } from '../lib/AppContext';
import { canEdit, CATEGORIES, listMilestones, type Milestone } from '../lib/data';
import { ageLabel, formatDate, todayISO } from '../lib/dates';
import { comingUp } from '../lib/suggestions';
import { colors, fonts } from '../theme';

export default function Timeline() {
  const insets = useSafeAreaInsets();
  const { child, children: nests, selectChild, userId } = useApp();
  const editor = canEdit(child?.role);
  const [items, setItems] = useState<Milestone[] | null>(null);
  const [filter, setFilter] = useState<string>('All');
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    if (!child) return;
    try {
      setError('');
      setItems(await listMilestones(child.id, userId ?? undefined));
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not load milestones.');
    }
  }, [child, userId]);

  // Reload whenever this screen comes back into view (after adding, editing or deleting).
  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  const visible = useMemo(() => (items ?? []).filter((m) => filter === 'All' || m.category === filter), [items, filter]);
  const suggestions = useMemo(
    () => (editor && child?.birthdate ? comingUp(child.birthdate, (items ?? []).map((m) => m.title)) : []),
    [child, items, editor],
  );

  if (!child) return null;
  const birth = child.birthdate;

  function switchNest() {
    const others = nests.filter((n) => n.id !== child!.id);
    const labels = [...others.map((n) => `${n.name}'s nest`), 'Add or join another nest', 'Cancel'];
    const choose = (i: number) => {
      if (i < others.length) {
        setItems(null);
        selectChild(others[i].id);
      } else if (i === others.length) router.push('/setup');
    };
    if (Platform.OS === 'ios') {
      ActionSheetIOS.showActionSheetWithOptions({ options: labels, cancelButtonIndex: labels.length - 1, title: 'Switch nest' }, choose);
    } else {
      Alert.alert('Switch nest', undefined, [
        ...labels.slice(0, -1).map((text, i) => ({ text, onPress: () => choose(i) })),
        { text: 'Cancel', style: 'cancel' as const },
      ]);
    }
  }

  const header = (
    <View>
      <View style={s.headRow}>
        <View style={s.headLeft}>
          <View style={s.avatar} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
            <Text style={s.avatarText}>{child.name.charAt(0).toUpperCase()}</Text>
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityHint="Switch to another child's nest"
            onPress={switchNest}
            style={{ flexShrink: 1 }}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
              <Text style={s.small}>{nests.length > 1 ? 'EverNest · switch' : 'EverNest'}</Text>
              <ChevronDown size={12} />
            </View>
            <Text accessibilityRole="header" style={s.h1} numberOfLines={2}>
              {child.name}’s milestones
            </Text>
          </Pressable>
        </View>
        {birth ? (
          <Text style={[s.small, { textAlign: 'right' }]}>
            {ageLabel(birth, todayISO())} old{'\n'}born {formatDate(birth)}
          </Text>
        ) : null}
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.filters}>
        {['All', ...CATEGORIES].map((c) => (
          <Chip key={c} label={c} selected={filter === c} onPress={() => setFilter(c)} />
        ))}
      </ScrollView>
      <ErrorText>{error}</ErrorText>
    </View>
  );

  const footer = suggestions.length ? (
    <View style={{ marginTop: 12 }}>
      <Text accessibilityRole="header" style={s.h2}>Coming up</Text>
      <Text style={[s.small, { marginBottom: 12 }]}>Firsts many babies reach around this age. Tap one when it happens.</Text>
      <View style={s.grid}>
        {suggestions.map((u) => (
          <Pressable
            key={u.title}
            accessibilityRole="button"
            accessibilityLabel={`Log ${u.title}, ${u.hint}`}
            onPress={() => router.push({ pathname: '/add', params: { title: u.title, category: u.category } })}
            style={({ pressed }) => [s.suggest, pressed && { backgroundColor: colors.sageSoft }]}
          >
            <Text style={s.suggestTitle}>{u.title}</Text>
            <Text style={s.small}>{u.hint}</Text>
          </Pressable>
        ))}
      </View>
    </View>
  ) : undefined;

  const empty =
    items === null ? (
      error ? undefined : <ActivityIndicator color={colors.sage} style={{ marginTop: 40 }} />
    ) : (
      <View style={s.empty}>
        <Text style={s.emptyTitle}>{filter === 'All' ? 'No milestones yet' : `Nothing in ${filter} yet`}</Text>
        <Text style={[s.small, { textAlign: 'center', fontSize: 14 }]}>
          {editor ? 'Tap the + button to add a photo or video and the story behind it.' : 'New milestones will show up here when they’re added.'}
        </Text>
        {filter === 'All' && editor && <PrimaryButton label="Add the first one" onPress={() => router.push('/add')} style={{ marginTop: 8, alignSelf: 'stretch' }} />}
      </View>
    );

  return (
    <View style={{ flex: 1, backgroundColor: colors.cream }}>
      <FlatList
        data={visible}
        keyExtractor={(m) => m.id}
        contentContainerStyle={{ padding: 20, paddingTop: insets.top + 16, paddingBottom: 32, gap: 16 }}
        ListHeaderComponent={header}
        ListFooterComponent={footer}
        ListEmptyComponent={empty}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            tintColor={colors.sage}
            onRefresh={async () => {
              setRefreshing(true);
              await load();
              setRefreshing(false);
            }}
          />
        }
        renderItem={({ item: m }) => (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`${m.title}, ${formatDate(m.happened_on)}`}
            onPress={() => router.push({ pathname: '/milestone/[id]', params: { id: m.id } })}
            style={({ pressed }) => [s.card, pressed && { opacity: 0.85 }]}
          >
            <MediaThumb m={m} style={s.thumb} />
            <View style={{ flex: 1, minWidth: 0, gap: 4 }}>
              <Text style={s.kicker}>
                {m.category}
                {birth ? ` · ${ageLabel(birth, m.happened_on)}` : ''}
              </Text>
              <Text style={s.cardTitle} numberOfLines={2}>{m.title}</Text>
              {m.story ? <Text style={s.story} numberOfLines={2}>{m.story}</Text> : null}
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                <Text style={s.small}>{formatDate(m.happened_on)}</Text>
                {m.heart_count ? (
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 2 }}>
                    <HeartIcon size={12} filled={m.hearted_by_me} />
                    <Text style={s.small}>{m.heart_count}</Text>
                  </View>
                ) : null}
                {m.note_count ? <Text style={s.small}>· {m.note_count} {m.note_count === 1 ? 'note' : 'notes'}</Text> : null}
                {m.audience === 'parents' ? <Text style={s.private}>Just parents</Text> : null}
              </View>
            </View>
          </Pressable>
        )}
      />
      <BottomBar active="timeline" />
    </View>
  );
}

const s = StyleSheet.create({
  headRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  headLeft: { flexDirection: 'row', alignItems: 'center', gap: 12, flexShrink: 1 },
  avatar: { width: 48, height: 48, borderRadius: 24, backgroundColor: colors.peach, alignItems: 'center', justifyContent: 'center' },
  avatarText: { fontFamily: fonts.display, fontSize: 20, color: colors.clay },
  small: { fontFamily: fonts.body, fontSize: 13, color: colors.muted, lineHeight: 18 },
  h1: { fontFamily: fonts.display, fontSize: 24, color: colors.ink, lineHeight: 28 },
  h2: { fontFamily: fonts.display, fontSize: 19, color: colors.ink, marginBottom: 4 },
  filters: { gap: 8, paddingVertical: 20 },
  card: { flexDirection: 'row', gap: 14, padding: 12, borderRadius: 18, backgroundColor: '#fff', shadowColor: '#3C2814', shadowOpacity: 0.08, shadowRadius: 3, shadowOffset: { width: 0, height: 1 }, elevation: 1 },
  thumb: { width: 84, height: 84, borderRadius: 12 },
  kicker: { fontFamily: fonts.bodyBold, fontSize: 12, color: colors.sage, textTransform: 'uppercase', letterSpacing: 0.5 },
  cardTitle: { fontFamily: fonts.display, fontSize: 18, color: colors.ink },
  story: { fontFamily: fonts.body, fontSize: 13, color: colors.muted, lineHeight: 18 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  suggest: { width: '48%', flexGrow: 1, minHeight: 56, padding: 12, borderRadius: 14, borderWidth: 1.5, borderStyle: 'dashed', borderColor: colors.dashed },
  suggestTitle: { fontFamily: fonts.bodyBold, fontSize: 14, color: colors.ink },
  private: { fontFamily: fonts.bodyBold, fontSize: 11, color: colors.clay, backgroundColor: colors.peach, paddingHorizontal: 6, paddingVertical: 1, borderRadius: 6, overflow: 'hidden' },
  empty: { alignItems: 'center', padding: 24, gap: 8, borderRadius: 18, backgroundColor: '#fff' },
  emptyTitle: { fontFamily: fonts.display, fontSize: 20, color: colors.ink },
});
