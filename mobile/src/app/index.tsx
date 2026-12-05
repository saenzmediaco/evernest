import { router, useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { ActionSheetIOS, ActivityIndicator, Alert, Platform, Pressable, RefreshControl, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BottomBar, useBottomBarSpace } from '../components/BottomBar';
import { syncWidgets } from '../lib/widgetSync';
import { Glass } from '../components/Glass';
import { ChevronDown, GearIcon, HeartIcon } from '../components/Icons';
import { MediaThumb } from '../components/MediaThumb';
import { ErrorText, PrimaryButton } from '../components/ui';
import { useApp } from '../lib/AppContext';
import { canEdit, CATEGORIES, nestTitle, listMilestones, type Milestone } from '../lib/data';
import { ageLabel, formatDate, monthsBetween, todayISO } from '../lib/dates';
import { onThisDay } from '../lib/onthisday';
import { comingUp } from '../lib/suggestions';
import { fonts } from '../theme';
import { makeStyles, useTheme } from '../lib/ThemeContext';
import { NestSymbol } from '../components/Logo';

/** Small tilts so the photos look like snapshots stuck on a fridge. */
const TILTS = ['-1deg', '2deg', '-2deg', '1.5deg', '-1.5deg', '1deg'];

export default function Timeline() {
  const s = useStyles();
  const { colors, categoryColor } = useTheme();
  const insets = useSafeAreaInsets();
  const barSpace = useBottomBarSpace(true);
  const { width } = useWindowDimensions();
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

  const all = useMemo(() => items ?? [], [items]);
  const visible = useMemo(() => all.filter((m) => filter === 'All' || m.category === filter), [all, filter]);
  const suggestions = useMemo(
    () => (editor && child?.birthdate ? comingUp(child.birthdate, all.map((m) => m.title)) : []),
    [child, all, editor],
  );
  const flashbacks = useMemo(() => onThisDay(all, todayISO()), [all]);
  // Keep the home screen widgets in step with this nest (does nothing in Expo Go).
  useEffect(() => {
    if (!child || items === null) return;
    syncWidgets({
      name: child.name,
      birthdate: child.birthdate,
      moments: items,
      flashbacks,
      suggestions: child.birthdate ? comingUp(child.birthdate, items.map((m) => m.title)) : [],
    });
  }, [child, items, flashbacks]);
  const hearts = useMemo(() => all.reduce((n, m) => n + (m.heart_count ?? 0), 0), [all]);

  if (!child) return null;
  const birth = child.birthdate;
  const months = birth ? monthsBetween(birth, todayISO()) : null;
  const newest = all[0];
  // Big age number scales with the screen so two or three digits never get cut off.
  const bigSize = Math.min(124, Math.round(width * 0.3));

  function switchNest() {
    const others = nests.filter((n) => n.id !== child!.id);
    const labels = [...others.map((n) => (n.family_name?.trim() ? `${n.name} · ${nestTitle(n)}` : nestTitle(n))), 'Add or join another nest', 'Cancel'];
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

  const open = (m: Milestone) => router.push({ pathname: '/milestone/[id]', params: { id: m.id } });

  return (
    <View style={{ flex: 1, backgroundColor: colors.cream }}>
      <ScrollView
        contentContainerStyle={{ padding: 18, paddingTop: insets.top + 64, paddingBottom: barSpace }}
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
      >
        {/* Big age */}
        <View style={s.hero}>
          {months !== null ? (
            <>
              <Text
                accessibilityLabel={`${months} months`}
                style={[s.bigNum, { fontSize: bigSize, lineHeight: Math.round(bigSize * 1.22), maxWidth: width * 0.52 }]}
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.5}
              >
                {String(months).padStart(2, '0')}
              </Text>
              <View style={{ flex: 1, paddingBottom: 18 }}>
                <Text style={s.heroLabel}>{months === 1 ? 'month' : 'months'}</Text>
                <Text accessibilityRole="header" style={s.heroName} numberOfLines={2}>with {child.name}</Text>
                {birth ? <Text style={s.small}>born {formatDate(birth)}</Text> : null}
              </View>
            </>
          ) : (
            <Text accessibilityRole="header" style={[s.heroName, { fontSize: 40, lineHeight: 44 }]}>{child.name}’s moments</Text>
          )}
        </View>

        <View style={s.stats}>
          <View style={[s.stat, { backgroundColor: colors.paperWarm }]}>
            <Text style={s.statNum}>{all.length}</Text>
            <Text style={s.statLabel}>{all.length === 1 ? 'moment' : 'moments'}</Text>
          </View>
          <View style={[s.stat, { backgroundColor: colors.paperWarm }]}>
            <HeartIcon size={16} filled />
            <Text style={s.statNum}>{hearts}</Text>
            <Text style={s.statLabel}>{hearts === 1 ? 'heart' : 'hearts'}</Text>
          </View>
        </View>


        {flashbacks.length ? (
          <View style={s.otd}>
            <Text accessibilityRole="header" style={s.otdTitle}>On this day</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 12, paddingVertical: 6, paddingHorizontal: 2 }}>
              {flashbacks.map((f, i) => {
                const cc = categoryColor(f.m.category);
                return (
                  <Pressable
                    key={f.m.id}
                    accessibilityRole="button"
                    accessibilityLabel={`${f.label}: ${f.m.title}`}
                    onPress={() => open(f.m)}
                    style={({ pressed }) => [s.otdCard, { transform: [{ rotate: TILTS[(i + 1) % TILTS.length] }] }, pressed && { opacity: 0.85 }]}
                  >
                    <MediaThumb m={f.m} toneOverride={cc.soft} style={s.otdPhoto} iconSize={24} />
                    <Text style={s.otdLabel} numberOfLines={1}>{f.label}</Text>
                    <Text style={s.otdMoment} numberOfLines={2}>{f.m.title}</Text>
                  </Pressable>
                );
              })}
            </ScrollView>
          </View>
        ) : null}

        {/* Color strip + filters */}
        <View style={s.strip} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
          {CATEGORIES.map((c) => (
            <View key={c} style={{ flex: 1, backgroundColor: categoryColor(c).fill }} />
          ))}
        </View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.filters}>
          {['All', ...CATEGORIES].map((c) => {
            const on = filter === c;
            const cc = c === 'All' ? { fill: colors.sage, onFill: colors.onSage, soft: colors.paperWarm } : categoryColor(c);
            return (
              <Pressable
                key={c}
                accessibilityRole="button"
                accessibilityState={{ selected: on }}
                onPress={() => setFilter(c)}
                style={[s.filter, { backgroundColor: on ? cc.fill : cc.soft, borderColor: on ? cc.fill : 'transparent' }]}
              >
                <Text style={[s.filterText, { color: on ? cc.onFill : colors.ink }]}>{c}</Text>
              </Pressable>
            );
          })}
        </ScrollView>

        <ErrorText>{error}</ErrorText>

        {/* Grid */}
        {items === null ? (
          error ? null : <ActivityIndicator color={colors.sage} style={{ marginTop: 40 }} />
        ) : visible.length === 0 ? (
          <View style={s.empty}>
            <Text style={s.emptyTitle}>{filter === 'All' ? 'No moments yet' : `Nothing in ${filter} yet`}</Text>
            <Text style={[s.small, { textAlign: 'center', fontSize: 14 }]}>
              {editor ? 'Tap the + button to add a photo or video and the story behind it.' : 'New moments will show up here when they’re added.'}
            </Text>
            {filter === 'All' && editor && <PrimaryButton label="Add the first one" onPress={() => router.push('/add')} style={{ marginTop: 8, alignSelf: 'stretch' }} />}
          </View>
        ) : (
          <View style={s.grid}>
            {visible.map((m, i) => {
              const cc = categoryColor(m.category);
              const big = i === 0;
              return (
                <Pressable
                  key={m.id}
                  accessibilityRole="button"
                  accessibilityLabel={`${m.title}, ${m.category}, ${formatDate(m.happened_on)}`}
                  onPress={() => open(m)}
                  style={({ pressed }) => [big ? s.tileBig : s.tile, { borderColor: cc.fill, transform: [{ rotate: TILTS[i % TILTS.length] }] }, pressed && { opacity: 0.85 }]}
                >
                  <MediaThumb m={m} toneOverride={cc.soft} style={StyleSheet.absoluteFill} iconSize={big ? 34 : 22} />
                  <View style={[s.tag, { backgroundColor: cc.fill }]}>
                    <Text style={[s.tagText, { color: cc.onFill }]} numberOfLines={1}>
                      {String(visible.length - i).padStart(2, '0')}{big ? ` · ${m.title}` : ''}
                    </Text>
                  </View>
                  {m.audience !== 'family' && (
                    <View style={s.lock}>
                      <Text style={s.lockText}>{m.audience === 'some' ? 'Chosen' : 'Parents'}</Text>
                    </View>
                  )}
                </Pressable>
              );
            })}
            {editor && (
              <Pressable accessibilityRole="button" accessibilityLabel="Add the next first" onPress={() => router.push('/add')} style={[s.tile, s.next, { transform: [{ rotate: '1deg' }] }]}>
                <Text style={s.nextPlus}>+</Text>
                <Text style={s.nextText}>next first?</Text>
              </Pressable>
            )}
          </View>
        )}

        {/* Newest moment, featured */}
        {newest && filter === 'All' ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Newest: ${newest.title}`}
            onPress={() => open(newest)}
            style={[s.feature, { backgroundColor: categoryColor(newest.category).fill }]}
          >
            <Text style={[s.featureKicker, { color: categoryColor(newest.category).onFill }]}>
              NEWEST · {newest.category.toUpperCase()}
              {birth ? ` · ${ageLabel(birth, newest.happened_on).toUpperCase()}` : ''}
            </Text>
            <Text style={[s.featureTitle, { color: categoryColor(newest.category).onFill }]}>{newest.title}</Text>
            {newest.story ? (
              <Text style={[s.featureStory, { color: categoryColor(newest.category).onFill }]} numberOfLines={3}>
                {newest.story}
              </Text>
            ) : null}
          </Pressable>
        ) : null}

        {suggestions.length ? (
          <View style={{ marginTop: 22 }}>
            <Text accessibilityRole="header" style={s.h2}>Coming up</Text>
            <Text style={[s.small, { marginBottom: 10 }]}>Firsts many babies reach around this age. Tap one when it happens.</Text>
            <View style={s.suggestWrap}>
              {suggestions.map((u) => (
                <Pressable
                  key={u.title}
                  accessibilityRole="button"
                  accessibilityLabel={`Log ${u.title}, ${u.hint}`}
                  onPress={() => router.push({ pathname: '/add', params: { title: u.title, category: u.category } })}
                  style={({ pressed }) => [s.suggest, { borderColor: categoryColor(u.category).fill }, pressed && { backgroundColor: categoryColor(u.category).soft }]}
                >
                  <Text style={s.suggestTitle}>{u.title}</Text>
                  <Text style={s.small}>{u.hint}</Text>
                </Pressable>
              ))}
            </View>
          </View>
        ) : null}
      </ScrollView>
      <BottomBar active="timeline" ask={`Ask about ${child.name}’s memories…`} />
      {/* Floating glass header: whose nest, albums, search, settings */}
      <View pointerEvents="box-none" style={[s.topRow, s.topFloat, { top: insets.top + 6 }]}>
        <Pressable accessibilityRole="button" accessibilityHint="Switch to another child's nest" onPress={switchNest} style={{ flexShrink: 1 }}>
          <Glass interactive style={s.pill}>
          <NestSymbol size={22} color={colors.ink} />
          <Text style={s.pillText} numberOfLines={1}>{child.name}</Text>
          <ChevronDown size={12} color={colors.ink} />
          </Glass>
        </Pressable>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <Pressable accessibilityRole="button" accessibilityLabel="Albums" onPress={() => router.push('/albums')}>
            <Glass interactive style={s.pill}>
              <Text style={s.pillText}>Albums</Text>
            </Glass>
          </Pressable>
          <Pressable accessibilityRole="button" accessibilityLabel="Search moments" onPress={() => router.push('/search')}>
            <Glass interactive style={s.pill}>
              <Text style={s.pillText}>Search</Text>
            </Glass>
          </Pressable>
          <Pressable accessibilityRole="button" accessibilityLabel="Settings" onPress={() => router.push('/settings')}>
            <Glass interactive style={s.gear}>
              <GearIcon size={18} />
            </Glass>
          </Pressable>
        </View>
      </View>
    </View>
  );
}

const useStyles = makeStyles((colors) => ({
  topRow: { flexDirection: 'row', justifyContent: 'space-between', gap: 10 },
  topFloat: { position: 'absolute', left: 14, right: 14 },
  pill: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 16, minHeight: 40, borderRadius: 20 },
  pillText: { fontFamily: fonts.bodyBold, fontSize: 15, color: colors.ink },
  gear: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  hero: { flexDirection: 'row', alignItems: 'flex-end', gap: 10, marginTop: 6 },
  bigNum: { fontFamily: fonts.display, color: colors.sage, letterSpacing: -2, paddingRight: 4, includeFontPadding: false },
  heroLabel: { fontFamily: fonts.bodyBold, fontSize: 16, color: colors.muted },
  heroName: { fontFamily: fonts.display, fontSize: 26, lineHeight: 30, color: colors.ink },
  small: { fontFamily: fonts.body, fontSize: 13, color: colors.muted, lineHeight: 18 },
  stats: { flexDirection: 'row', gap: 8, marginTop: 4 },
  stat: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 14, minHeight: 38, borderRadius: 19 },
  statNum: { fontFamily: fonts.display, fontSize: 17, color: colors.ink },
  statLabel: { fontFamily: fonts.bodySemi, fontSize: 14, color: colors.ink },
  otd: { marginTop: 16, padding: 14, paddingBottom: 10, borderRadius: 22, backgroundColor: colors.sageSoft },
  otdTitle: { fontFamily: fonts.display, fontSize: 19, color: colors.ink, marginBottom: 4 },
  otdCard: { width: 128, padding: 7, paddingBottom: 10, borderRadius: 14, backgroundColor: colors.paper, gap: 3 },
  otdPhoto: { width: '100%', aspectRatio: 1, borderRadius: 10 },
  otdLabel: { fontFamily: fonts.bodyBold, fontSize: 11, color: colors.sageDark, marginTop: 4 },
  otdMoment: { fontFamily: fonts.heading, fontSize: 14, lineHeight: 17, color: colors.ink },
  strip: { flexDirection: 'row', height: 10, borderRadius: 5, overflow: 'hidden', marginTop: 20 },
  filters: { gap: 8, paddingVertical: 14 },
  filter: { paddingHorizontal: 16, minHeight: 38, borderRadius: 19, borderWidth: 1.5, justifyContent: 'center' },
  filterText: { fontFamily: fonts.bodyBold, fontSize: 14 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 9, paddingVertical: 4, justifyContent: 'flex-start' },
  tileBig: { width: '100%', aspectRatio: 1.45, borderRadius: 22, borderWidth: 4, overflow: 'hidden' },
  tile: { width: '31.5%', aspectRatio: 1, borderRadius: 18, borderWidth: 4, overflow: 'hidden' },
  tag: { position: 'absolute', left: 8, bottom: 8, maxWidth: '85%', paddingHorizontal: 9, paddingVertical: 3, borderRadius: 10 },
  tagText: { fontFamily: fonts.display, fontSize: 13 },
  lock: { position: 'absolute', top: 8, left: 8, paddingHorizontal: 7, paddingVertical: 2, borderRadius: 8, backgroundColor: 'rgba(59,53,48,.7)' },
  lockText: { fontFamily: fonts.bodyBold, fontSize: 10, color: '#fff' },
  next: { borderStyle: 'dashed', borderWidth: 2, borderColor: colors.sage, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.paper },
  nextPlus: { fontFamily: fonts.display, fontSize: 30, lineHeight: 34, color: colors.sage },
  nextText: { fontFamily: fonts.bodyBold, fontSize: 12, color: colors.sage },
  feature: { marginTop: 18, padding: 18, borderRadius: 20, gap: 6 },
  featureKicker: { fontFamily: fonts.bodyBold, fontSize: 11, letterSpacing: 1, opacity: 0.85 },
  featureTitle: { fontFamily: fonts.display, fontSize: 26, lineHeight: 30 },
  featureStory: { fontFamily: fonts.body, fontSize: 15, lineHeight: 21 },
  h2: { fontFamily: fonts.display, fontSize: 22, color: colors.ink, marginBottom: 2 },
  suggestWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  suggest: { width: '48%', flexGrow: 1, minHeight: 56, padding: 12, borderRadius: 18, borderWidth: 2, borderStyle: 'dashed', backgroundColor: colors.paper },
  suggestTitle: { fontFamily: fonts.bodyBold, fontSize: 15, color: colors.ink },
  empty: { alignItems: 'center', padding: 24, gap: 8, borderRadius: 22, backgroundColor: colors.paper },
  emptyTitle: { fontFamily: fonts.display, fontSize: 22, color: colors.ink },
}));
