import { router, useFocusEffect } from 'expo-router';
import { EmptyState } from '../components/EmptyState';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Animated, Pressable, RefreshControl, ScrollView, Text, useWindowDimensions, View, type NativeScrollEvent, type NativeSyntheticEvent } from 'react-native';
import { Dialog } from '../lib/dialog';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BottomBar, useBottomBarSpace } from '../components/BottomBar';
import { syncWidgets } from '../lib/widgetSync';
import { Glass } from '../components/Glass';
import { ChevronDown, GearIcon, HeartIcon, MusicIcon, SearchIcon } from '../components/Icons';
import { PhotoCard } from '../components/PhotoCard';
import { VideoStillImage } from '../components/VideoFrame';
import { listMomentDrafts, type MomentDraft } from '../lib/drafts';
import { Image } from 'expo-image';
import { ErrorText } from '../components/ui';
import { useApp } from '../lib/AppContext';
import { openPlus, takeWelcomePending, usePlan } from '../lib/PlanContext';
import { canEdit, CATEGORIES, nestTitle, listActivity, listMilestones, listSongs, type Milestone, type Song } from '../lib/data';
import { SongCard } from '../components/SongCard';
import { songAge } from '../lib/songs';
import { ageParts, formatDate, todayISO } from '../lib/dates';
import { onThisDay } from '../lib/onthisday';
import { comingUp } from '../lib/suggestions';
import { todaysActivities } from '../lib/activities';
import { fonts, lift, radius, raised, tabular } from '../theme';
import Svg, { Defs, RadialGradient, Rect, Stop } from 'react-native-svg';
import { CountUp, PressableScale, ScreenIn } from '../components/Motion';
import { MomentGridSkeleton } from '../components/Skeleton';
import { tick } from '../lib/haptics';
import { makeStyles, useTheme } from '../lib/ThemeContext';
import { BOLD } from '../themes';
import { NestSymbol } from '../components/Logo';
import { LinearGradient } from 'expo-linear-gradient';
import { ChildAvatar } from '../components/ChildAvatar';
import { ChildCover } from '../components/ChildCover';
import { RecentMoments } from '../components/RecentMoments';
import { StatusBar } from 'expo-status-bar';
import { NewRing } from '../components/NewRing';
import { openViewer } from '../lib/viewer';
import { lastSeen, markSeen } from '../lib/seen';

import { Illustration } from '../components/Illustration';

/** The same space above every section on Home. */
const SECTION = 32;

/** Bright card colors, in order, so neighbors never match. */
const TRY_COLORS = [BOLD.teal, BOLD.coral, BOLD.blue];
const NEXT_COLORS = [BOLD.blue, BOLD.coral, BOLD.yellow, BOLD.teal];

export default function Timeline() {
  const s = useStyles();
  const { colors, categoryColor, mode } = useTheme();
  const insets = useSafeAreaInsets();
  const barSpace = useBottomBarSpace();
  const { width, height: screenH } = useWindowDimensions();
  const { child, children: nests, selectChild, userId } = useApp();
  const editor = canEdit(child?.role);
  const [items, setItems] = useState<Milestone[] | null>(null);
  const [filter, setFilter] = useState<string>('All');
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  // Songs on repeat: null until loaded, or when the step 9 database update hasn't been run (then the section stays hidden).
  const [songs, setSongs] = useState<Song[] | null>(null);

  // When this phone last looked at the nest's moments, for the ring around the child's photo.
  const [seenAt, setSeenAt] = useState<string | null>(null);
  const [activityNew, setActivityNew] = useState(false);

  const load = useCallback(async () => {
    if (!child) return;
    listSongs(child.id).then(setSongs).catch(() => setSongs(null));
    lastSeen('moments', child.id).then((v) => {
      if (v) return setSeenAt(v);
      // First visit on this phone: start counting new moments from now.
      const now = new Date().toISOString();
      markSeen('moments', child.id, now);
      setSeenAt(now);
    });
    if (canEdit(child.role)) {
      Promise.all([listActivity(child.id, userId ?? undefined, 1), lastSeen('activity', child.id)])
        .then(([a, seen]) => setActivityNew(!!a[0] && (!seen || a[0].created_at > seen)))
        .catch(() => setActivityNew(false));
    }
    try {
      setError('');
      setItems(await listMilestones(child.id, userId ?? undefined));
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not load milestones.');
    }
  }, [child, userId]);

  // Reload whenever this screen comes back into view (after adding, editing or deleting).
  const [drafts, setDrafts] = useState<MomentDraft[]>([]);
  const { active: paywallOn, plus, refresh: refreshPlan } = usePlan();
  useFocusEffect(
    useCallback(() => {
      load();
      refreshPlan();
      if (child) listMomentDrafts(child.id).then(setDrafts);
    }, [load, child, refreshPlan]),
  );

  // Once, after the first nest is started: a skippable look at what Plus adds.
  useEffect(() => {
    if (!paywallOn || plus || !editor) return;
    takeWelcomePending().then((show) => show && openPlus('welcome'));
  }, [paywallOn, plus, editor]);

  const all = useMemo(() => items ?? [], [items]);
  // New moments from someone else since this phone last looked. The first visit only sets the starting point.
  const fresh = useMemo(
    () => (seenAt ? all.filter((m) => m.created_by !== userId && m.created_at > seenAt).sort((a, b) => (a.created_at < b.created_at ? -1 : 1)) : []),
    [all, seenAt, userId],
  );
  function openFresh() {
    if (!child || !fresh.length) return;
    openViewer(fresh, 0, 'New');
    const now = new Date().toISOString();
    markSeen('moments', child.id, now);
    setSeenAt(now);
  }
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

  // With a profile photo, Home opens on it full width; without one, the round bubble invites a parent to add it.
  const cover = !!child?.avatar_url;
  const coverH = Math.round(Math.min(width * 1.1, screenH * 0.55));
  // The solid fade behind the floating buttons only appears once the cover has scrolled away.
  const [scrollY] = useState(() => new Animated.Value(0));
  const [pastCover, setPastCover] = useState(false);
  const coverEnd = coverH - insets.top - 64;
  const onScroll = useMemo(
    () =>
      Animated.event([{ nativeEvent: { contentOffset: { y: scrollY } } }], {
        useNativeDriver: true,
        listener: (e: NativeSyntheticEvent<NativeScrollEvent>) => setPastCover(e.nativeEvent.contentOffset.y > coverEnd - 40),
      }),
    [scrollY, coverEnd],
  );
  const [focused, setFocused] = useState(true);
  useFocusEffect(
    useCallback(() => {
      setFocused(true);
      return () => setFocused(false);
    }, []),
  );

  if (!child) return null;
  const birth = child.birthdate;
  const age = birth ? ageParts(birth, todayISO()) : null;
  // Big age number scales with the screen so two or three digits never get cut off.
  const bigSize = Math.min(96, Math.round(width * 0.22));
  const pairSize = Math.min(84, Math.round(width * 0.18));
  const avatarSize = Math.min(80, Math.round(width * 0.19));

  function switchNest() {
    const others = nests.filter((n) => n.id !== child!.id);
    const labels = [...others.map((n) => (n.family_name?.trim() ? `${n.name} · ${nestTitle(n)}` : nestTitle(n))), 'Add or join another nest', 'Cancel'];
    const choose = (i: number) => {
      if (i < others.length) {
        setItems(null);
        selectChild(others[i].id);
      } else if (i === others.length) router.push('/setup');
    };
    Dialog.alert('Switch nest', undefined, [
      ...labels.slice(0, -1).map((text, i) => ({ text, onPress: () => choose(i) })),
      { text: 'Cancel', style: 'cancel' as const },
    ]);
  }

  const newLabel = `${fresh.length} new ${fresh.length === 1 ? 'moment' : 'moments'}. Tap to see.`;
  // On the cover the photo is already behind the age, so the round bubble isn't repeated.
  const bubble = cover ? null : (
    <View style={{ alignSelf: 'center' }}>
      <NewRing size={avatarSize} active={fresh.length > 0} onPress={openFresh} label={newLabel}>
        <ChildAvatar child={child} size={avatarSize} />
      </NewRing>
    </View>
  );
  const hero = age && age.unit.includes(', ') ? (
    // From the first birthday: years and months side by side, both numbers the same big size.
    <View accessibilityLabel={`${age.big} ${age.unit} with ${child.name}`}>
      <View style={s.heroPairs}>
        {bubble}
        {[
          { n: age.big, u: age.unit.split(', ')[0] },
          { n: age.unit.split(', ')[1].split(' ')[0], u: age.unit.split(', ')[1].split(' ')[1] },
        ].map((p) => (
          <View key={p.u} style={s.heroPair}>
            <Text
              style={[s.bigNum, { fontSize: pairSize, lineHeight: Math.round(pairSize * 1.22) }]}
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.5}
            >
              <CountUp value={Number(p.n)} />
            </Text>
            <Text style={[s.heroLabel, { fontSize: Math.round(pairSize * 0.3), paddingBottom: Math.round(pairSize * 0.2) }]}>
              {p.u.startsWith('year') ? 'YR' : 'M'}
            </Text>
          </View>
        ))}
      </View>
      <Text accessibilityRole="header" style={s.heroName} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.6}>with {child.name}</Text>
      {birth && !cover ? <Text style={s.small}>born {formatDate(birth)}</Text> : null}
    </View>
  ) : (
    <View style={s.hero}>
      {bubble}
      {age ? (
        <>
          <Text
            accessibilityLabel={`${age.big} ${age.unit}`}
            style={[s.bigNum, { fontSize: bigSize, lineHeight: Math.round(bigSize * 1.22), maxWidth: width * 0.4 }]}
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.5}
          >
            <CountUp value={Number(age.big)} />
          </Text>
          <View style={{ flex: 1, paddingBottom: 18 }}>
            <Text style={s.heroLabel}>{age.unit}</Text>
            <Text accessibilityRole="header" style={s.heroName} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.6}>with {child.name}</Text>
            {birth && !cover ? <Text style={s.small}>born {formatDate(birth)}</Text> : null}
          </View>
        </>
      ) : (
        <Text accessibilityRole="header" style={[s.heroName, { fontSize: 40, lineHeight: 44 }]}>{child.name}’s moments</Text>
      )}
    </View>
  );

  return (
    <View style={{ flex: 1, backgroundColor: colors.cream }}>
      {/* White clock and battery while they sit on the photo; back to normal once it scrolls away or another screen opens */}
      {cover && focused && !pastCover ? <StatusBar style="light" /> : null}
      <ScreenIn>
      <Animated.ScrollView
        onScroll={onScroll}
        scrollEventThrottle={16}
        contentContainerStyle={{ padding: 18, paddingTop: cover ? 0 : insets.top + 64, paddingBottom: barSpace }}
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
        {/* A soft glow of the nest's color behind the age, instead of a flat page */}
        {cover ? null : (
          <View pointerEvents="none" style={[s.glow, { top: -(insets.top + 64), width }]}>
            <Svg width={width} height={460}>
              <Defs>
                <RadialGradient id="glowA" cx="22%" cy="42%" rx="62%" ry="52%">
                  <Stop offset="0" stopColor={colors.sage} stopOpacity={mode === 'dark' ? 0.28 : 0.2} />
                  <Stop offset="1" stopColor={colors.sage} stopOpacity={0} />
                </RadialGradient>
                <RadialGradient id="glowB" cx="88%" cy="18%" rx="48%" ry="40%">
                  <Stop offset="0" stopColor={colors.clay} stopOpacity={mode === 'dark' ? 0.16 : 0.18} />
                  <Stop offset="1" stopColor={colors.clay} stopOpacity={0} />
                </RadialGradient>
              </Defs>
              <Rect x="0" y="0" width={width} height={460} fill="url(#glowA)" />
              <Rect x="0" y="0" width={width} height={460} fill="url(#glowB)" />
            </Svg>
          </View>
        )}
        {cover ? (
          <View style={s.bleed}>
            <ChildCover child={child} height={coverH}>
              <View style={{ paddingHorizontal: 18 }}>{hero}</View>
            </ChildCover>
          </View>
        ) : (
          hero
        )}

        {/* Moments and hearts as two small pills under the name */}
        <View style={s.stats}>
          <View style={[s.statPill, { backgroundColor: BOLD.coral.fill }]}>
            <Text style={s.statText}>{all.length}</Text>
            <Text style={s.statText}>{all.length === 1 ? 'moment' : 'moments'}</Text>
          </View>
          <View style={[s.statPill, { backgroundColor: BOLD.yellow.fill }]}>
            <HeartIcon size={13} filled color={BOLD.yellow.on} />
            <Text style={s.statText}>{hearts}</Text>
            <Text style={s.statText}>{hearts === 1 ? 'heart' : 'hearts'}</Text>
          </View>
          {/* The cover has no ring around it, so new moments from family get a pill of their own */}
          {cover && fresh.length ? (
            <Pressable accessibilityRole="button" accessibilityLabel={newLabel} hitSlop={8} onPress={openFresh} style={({ pressed }) => [s.statPill, { backgroundColor: BOLD.blue.fill }, pressed && { opacity: 0.85 }]}>
              <Text style={[s.statText, { color: BOLD.blue.on }]}>{fresh.length} new</Text>
            </Pressable>
          ) : null}
        </View>

        {/* The newest moments, right where the app opens */}
        {items === null && error ? null : (
          <View style={{ marginTop: 24 }}>
            <RecentMoments name={child.name} items={items} editor={editor} />
          </View>
        )}

        {/* On this day, like the widget */}
        {flashbacks.length ? (
          <View style={{ marginTop: SECTION, gap: 10 }}>
            <PhotoCard
              m={flashbacks[0].m}
              kicker="ON THIS DAY"
              label={flashbacks[0].label}
              titleSize={20}
              style={{ height: 180 }}
              accessibilityLabel={`On this day, ${flashbacks[0].label}: ${flashbacks[0].m.title}`}
              href={{ pathname: '/milestone/[id]', params: { id: flashbacks[0].m.id } }}
            />
          </View>
        ) : null}

        {/* Play ideas for this age (CDC tips), a few each day */}
        {birth && todaysActivities(birth).length ? (
          <View style={{ marginTop: SECTION }}>
            <Pressable accessibilityRole="button" accessibilityLabel="See all things to try" onPress={() => router.push('/activities')} style={s.kickerRow}>
              <Text accessibilityRole="header" style={[s.kicker, { marginBottom: 0, flexShrink: 1 }]} numberOfLines={1}>Things to try with {child.name}</Text>
              <Text style={s.seeAll}>See all ›</Text>
            </Pressable>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={s.bleed} contentContainerStyle={[s.bleedIn, { gap: 10 }]}>
              {todaysActivities(birth).map((a, i) => {
                const c = TRY_COLORS[i % TRY_COLORS.length];
                return (
                <Pressable
                  key={a.title}
                  accessibilityRole="button"
                  accessibilityLabel={`${a.title}. ${a.how}`}
                  onPress={() => router.push('/activities')}
                  style={({ pressed }) => [s.activity, { backgroundColor: c.fill }, pressed && { opacity: 0.85 }]}
                >
                  <Illustration name={a.art} size={76} style={{ height: 88, marginBottom: 8, backgroundColor: c.bed }} />
                  <Text style={[s.suggestTitle, { color: c.on }]} numberOfLines={1}>{a.title}</Text>
                  <Text style={[s.small, { color: c.on }]} numberOfLines={3}>{a.how}</Text>
                </Pressable>
                );
              })}
            </ScrollView>
          </View>
        ) : null}

        {/* Song on repeat: the newest one, or a gentle prompt to add the first */}
        {songs && (songs.length || editor) ? (
          <View style={{ marginTop: SECTION }}>
            <Pressable accessibilityRole="button" accessibilityLabel="See all songs on repeat" onPress={() => router.push('/songs')} style={s.kickerRow}>
              <Text accessibilityRole="header" style={[s.kicker, { marginBottom: 0, flexShrink: 1 }]} numberOfLines={1}>On repeat</Text>
              {songs.length ? <Text style={s.seeAll}>{songs.length > 1 ? `All ${songs.length} songs ›` : 'See all ›'}</Text> : null}
            </Pressable>
            {songs.length ? (
              <SongCard
                title={songs[0].title}
                artist={songs[0].artist}
                artworkUrl={songs[0].artwork_url}
                previewUrl={songs[0].preview_url}
                tone={BOLD.yellow}
                kicker={songAge(songs[0].heard_on, child.birthdate, child.name, formatDate(songs[0].heard_on)).toUpperCase()}
                onPress={() => router.push('/songs')}
              />
            ) : (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Add the song ${child.name} loves right now`}
                onPress={() => router.push({ pathname: '/song/[id]', params: { id: 'new' } })}
                style={({ pressed }) => [s.songPrompt, pressed && { opacity: 0.85 }]}
              >
                <View style={s.songPromptIcon}><MusicIcon size={22} color="#FFFFFF" /></View>
                <View style={{ flex: 1 }}>
                  <Text style={[s.suggestTitle, { color: BOLD.yellow.on }]}>What’s {child.name} listening to?</Text>
                  <Text style={[s.small, { color: BOLD.yellow.on }]}>Save the song on repeat at this age.</Text>
                </View>
              </Pressable>
            )}
          </View>
        ) : null}

        {/* More from this day, after Things to try */}
        {flashbacks.length > 1 ? (
          <View style={{ marginTop: 12 }}>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={s.bleed} contentContainerStyle={[s.bleedIn, { gap: 10 }]}>
              {flashbacks.slice(1).map((f) => (
                <PhotoCard
                  key={f.m.id}
                  m={f.m}
                  label={f.label}
                  titleSize={13}
                  style={{ width: 132, height: 132, borderRadius: 18 }}
                  accessibilityLabel={`${f.label}: ${f.m.title}`}
                  href={{ pathname: '/milestone/[id]', params: { id: f.m.id } }}
                />
              ))}
            </ScrollView>
          </View>
        ) : null}

        {/* Coming up, lower down, above Moments */}
        {suggestions.length ? (
          <View style={{ marginTop: SECTION }}>
            <Text accessibilityRole="header" style={s.kicker}>Coming up for {child.name}</Text>
            <View style={s.suggestWrap}>
              {suggestions.map((u, i) => {
                const c = NEXT_COLORS[i % NEXT_COLORS.length];
                return (
                <Pressable
                  key={u.title}
                  accessibilityRole="button"
                  accessibilityLabel={`Log ${u.title}, ${u.hint}`}
                  onPress={() => router.push({ pathname: '/add', params: { title: u.title, category: u.category } })}
                  style={({ pressed }) => [s.suggest, { backgroundColor: c.fill }, pressed && { opacity: 0.85 }]}
                >
                  <Text style={[s.suggestTitle, { color: c.on }]}>{u.title}</Text>
                  <Text style={[s.small, { color: c.on }]}>{u.hint}</Text>
                </Pressable>
                );
              })}
            </View>
          </View>
        ) : null}

        {/* Moments */}
        <Text accessibilityRole="header" style={s.h2}>All moments</Text>
        {editor && drafts.length ? (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={[s.bleed, { marginTop: 12 }]} contentContainerStyle={[s.bleedIn, { gap: 8 }]}>
            {drafts.map((d) => (
              <Pressable
                key={d.id}
                accessibilityRole="button"
                accessibilityLabel={`Draft: ${d.title || 'untitled moment'}. Tap to finish it.`}
                onPress={() => router.push({ pathname: '/add', params: { draft: d.id } })}
                style={({ pressed }) => [s.draft, pressed && { opacity: 0.8 }]}
              >
                <View style={s.draftThumb}>
                  {d.media?.type === 'photo' ? <Image source={{ uri: d.media.uri }} style={{ width: '100%', height: '100%' }} contentFit="cover" /> : d.media ? <VideoStillImage videoKey={d.media.uri} uri={d.media.uri} /> : null}
                </View>
                <View style={{ flexShrink: 1 }}>
                  <Text style={s.suggestTitle} numberOfLines={1}>{d.title || 'Untitled moment'}</Text>
                  <Text style={s.small}>Draft · tap to finish</Text>
                </View>
              </Pressable>
            ))}
          </ScrollView>
        ) : null}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={s.bleed} contentContainerStyle={[s.bleedIn, s.filters]}>
          {['All', ...CATEGORIES].map((c) => {
            const on = filter === c;
            return (
              <Pressable
                key={c}
                accessibilityRole="button"
                accessibilityState={{ selected: on }}
                onPress={() => {
                  if (c !== filter) tick();
                  setFilter(c);
                }}
                style={[s.filter, !on && lift(mode), on && { backgroundColor: colors.sage }]}
              >
                {c === 'All' ? null : <View style={[s.dot, { backgroundColor: categoryColor(c).fill }]} />}
                <Text style={[s.filterText, on && { color: colors.onSage }]}>{c}</Text>
              </Pressable>
            );
          })}
        </ScrollView>

        <ErrorText>{error}</ErrorText>

        {items === null ? (
          error ? null : <MomentGridSkeleton />
        ) : visible.length === 0 ? (
          <EmptyState
            art="camera"
            title={filter === 'All' ? 'No moments yet' : `Nothing in ${filter} yet`}
            text={editor ? 'Add a photo or video and the story behind it.' : 'New moments will show up here when they’re added.'}
            action={filter === 'All' && editor ? 'Add the first one' : undefined}
            onAction={() => router.push('/add')}
          />
        ) : (
          <View style={s.grid}>
            {visible.map((m, i) => {
              const cc = categoryColor(m.category);
              const big = i === 0;
              return (
                <PhotoCard
                  key={m.id}
                  m={m}
                  label={m.category}
                  labelColor={cc.fill}
                  titleSize={big ? 19 : 14}
                  badge={m.audience !== 'family' ? (m.audience === 'some' ? 'Chosen' : 'Parents') : undefined}
                  style={big ? s.tileBig : s.tile}
                  accessibilityLabel={`${m.title}, ${m.category}, ${formatDate(m.happened_on)}`}
                  href={{ pathname: '/milestone/[id]', params: { id: m.id } }}
                />
              );
            })}
            {editor && (
              <PressableScale accessibilityRole="button" accessibilityLabel="Add the next first" onPress={() => router.push('/add')} style={[s.tile, s.next, lift(mode)]}>
                <View style={[s.nextCircle, raised(colors.sage, mode)]}>
                  <Text style={s.nextPlus}>+</Text>
                </View>
                <Text style={s.nextText}>Add a moment</Text>
              </PressableScale>
            )}
          </View>
        )}
      </Animated.ScrollView>
      </ScreenIn>
      <BottomBar active="timeline" />
      {/* Soft fade under the floating buttons so scrolled content doesn't show through behind them */}
      <Animated.View
        pointerEvents="none"
        style={{
          position: 'absolute', top: 0, left: 0, right: 0, height: insets.top + 64,
          opacity: cover ? scrollY.interpolate({ inputRange: [coverEnd - 80, coverEnd], outputRange: [0, 1], extrapolate: 'clamp' }) : 1,
        }}
      >
        <LinearGradient colors={[colors.cream, colors.cream, `${colors.cream}00`]} locations={[0, 0.6, 1]} style={{ flex: 1 }} />
      </Animated.View>
      {/* Floating glass header: whose nest, albums, search, settings */}
      <View pointerEvents="box-none" style={[s.topRow, s.topFloat, { top: insets.top + 6 }]}>
        <Pressable accessibilityRole="button" accessibilityHint="Switch to another child's nest" onPress={switchNest} style={{ flexShrink: 1 }}>
          <Glass interactive style={s.pill}>
          <NestSymbol size={26} crop />
          <Text style={s.pillText} numberOfLines={1}>{child.name}</Text>
          <ChevronDown size={12} color={colors.ink} />
          </Glass>
        </Pressable>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          {editor ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={activityNew ? 'Activity, new hearts or notes' : 'Activity'}
              onPress={() => {
                setActivityNew(false);
                router.push('/activity');
              }}
            >
              <Glass interactive style={s.gear}>
                <HeartIcon size={18} color={colors.ink} />
                {activityNew ? <View style={s.newDot} /> : null}
              </Glass>
            </Pressable>
          ) : null}
          <Pressable accessibilityRole="button" accessibilityLabel="Search or ask about memories" onPress={() => router.push('/search')}>
            <Glass interactive style={s.gear}>
              <SearchIcon size={18} />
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
  pillText: { ...fonts.bodyBold, fontSize: 15, color: colors.ink },
  gear: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  newDot: { position: 'absolute', top: 8, right: 8, width: 9, height: 9, borderRadius: 5, backgroundColor: colors.sage, borderWidth: 1.5, borderColor: colors.cream },
  hero: { flexDirection: 'row', alignItems: 'flex-end', gap: 10 },
  bigNum: { ...fonts.display, ...tabular, color: colors.sage, letterSpacing: -2, paddingRight: 4, includeFontPadding: false },
  heroPairs: { flexDirection: 'row', alignItems: 'flex-end', gap: 12 },
  heroPair: { flexDirection: 'row', alignItems: 'flex-end', gap: 4, flexShrink: 1 },
  heroLabel: { ...fonts.bodyBold, fontSize: 16, color: colors.muted },
  heroName: { ...fonts.display, fontSize: 26, lineHeight: 30, color: colors.ink },
  glow: { position: 'absolute', left: -18, height: 460 },
  stats: { flexDirection: 'row', gap: 8, marginTop: 12 },
  statPill: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 13, paddingVertical: 7, borderRadius: radius.pill },
  statText: { ...fonts.bodyBold, ...tabular, fontSize: 14, color: BOLD.coral.on },
  // One heading style for every section on Home.
  kicker: { ...fonts.display, fontSize: 22, letterSpacing: -0.4, color: colors.ink, marginBottom: 12 },
  bleed: { marginHorizontal: -18 },
  bleedIn: { paddingHorizontal: 18 },
  small: { ...fonts.body, fontSize: 12.5, color: colors.muted, lineHeight: 17 },
  h2: { ...fonts.display, fontSize: 22, letterSpacing: -0.4, color: colors.ink, marginTop: SECTION },
  filters: { gap: 8, paddingVertical: 12 },
  filter: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 14, minHeight: 36, borderRadius: radius.pill, backgroundColor: colors.paper },
  dot: { width: 8, height: 8, borderRadius: 4 },
  filterText: { ...fonts.bodyBold, fontSize: 13.5, color: colors.ink },
  // alignItems flex-start: with the default stretch, Yoga gives aspect-ratio tiles zero height in a wrapping row.
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, justifyContent: 'space-between', alignItems: 'flex-start' },
  tileBig: { width: '100%', aspectRatio: 1.35 },
  tile: { width: '48.4%', aspectRatio: 0.9, borderRadius: radius.md },
  next: { alignItems: 'center', justifyContent: 'center', gap: 8, backgroundColor: colors.paper, borderRadius: radius.md },
  nextCircle: { width: 52, height: 52, borderRadius: 26, backgroundColor: colors.sage, alignItems: 'center', justifyContent: 'center' },
  nextPlus: { ...fonts.body, fontSize: 32, lineHeight: 36, color: colors.onSage },
  nextText: { ...fonts.bodyBold, fontSize: 14, color: colors.ink },
  draft: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 8, paddingRight: 16, maxWidth: 260, borderRadius: 18, backgroundColor: colors.paper, borderWidth: 1.5, borderStyle: 'dashed', borderColor: colors.line },
  draftThumb: { width: 44, height: 44, borderRadius: 12, overflow: 'hidden', backgroundColor: colors.paperWarm },
  kickerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12, minHeight: 28 },
  seeAll: { ...fonts.bodyBold, fontSize: 13, color: colors.sageDark },
  activity: { width: 190, padding: 12, borderRadius: 22, gap: 3 },
  suggestWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  suggest: { width: '48%', flexGrow: 1, minHeight: 64, padding: 14, borderRadius: 20, gap: 2 },
  suggestTitle: { ...fonts.bodyBold, fontSize: 15, color: colors.ink },
  songPrompt: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderRadius: 22, backgroundColor: BOLD.yellow.fill },
  songPromptIcon: { width: 44, height: 44, borderRadius: 22, backgroundColor: BOLD.yellow.on, alignItems: 'center', justifyContent: 'center' },
  empty: { alignItems: 'center', padding: 24, gap: 8, borderRadius: radius.lg, backgroundColor: colors.paper },
  emptyTitle: { ...fonts.display, fontSize: 22, color: colors.ink },
}));
