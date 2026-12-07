import { router, useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Pressable, RefreshControl, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { Dialog } from '../lib/dialog';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BottomBar, useBottomBarSpace } from '../components/BottomBar';
import { syncWidgets } from '../lib/widgetSync';
import { Glass } from '../components/Glass';
import { ChevronDown, GearIcon, HeartIcon, MusicIcon, SearchIcon } from '../components/Icons';
import { PhotoCard } from '../components/PhotoCard';
import { listMomentDrafts, type MomentDraft } from '../lib/drafts';
import { Image } from 'expo-image';
import { ErrorText, PrimaryButton } from '../components/ui';
import { useApp } from '../lib/AppContext';
import { openPlus, takeWelcomePending, usePlan } from '../lib/PlanContext';
import { canEdit, CATEGORIES, nestTitle, listActivity, listAlbums, listMilestones, listSongs, type Album, type Milestone, type Song } from '../lib/data';
import { SongCard } from '../components/SongCard';
import { songAge } from '../lib/songs';
import { ageParts, formatDate, todayISO } from '../lib/dates';
import { onThisDay } from '../lib/onthisday';
import { comingUp } from '../lib/suggestions';
import { todaysActivities } from '../lib/activities';
import { fonts, lift, radius, tabular } from '../theme';
import { CountUp, FadeIn, PressableScale } from '../components/Motion';
import { MomentGridSkeleton } from '../components/Skeleton';
import { tick } from '../lib/haptics';
import { makeStyles, useTheme } from '../lib/ThemeContext';
import { NestSymbol } from '../components/Logo';
import { LinearGradient } from 'expo-linear-gradient';
import { ChildAvatar } from '../components/ChildAvatar';
import { HighlightCircle, NewRing } from '../components/NewRing';
import { MediaThumb } from '../components/MediaThumb';
import { openViewer } from '../lib/viewer';
import { lastSeen, markSeen } from '../lib/seen';

import { Illustration } from '../components/Illustration';

/** The + and links stay brand Coral in every color theme, to match the + button. */
const BRAND_CORAL = '#F06455';

export default function Timeline() {
  const s = useStyles();
  const { colors, categoryColor, mode } = useTheme();
  const insets = useSafeAreaInsets();
  const barSpace = useBottomBarSpace();
  const { width } = useWindowDimensions();
  const { child, children: nests, selectChild, userId } = useApp();
  const editor = canEdit(child?.role);
  const [items, setItems] = useState<Milestone[] | null>(null);
  const [filter, setFilter] = useState<string>('All');
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  // Songs on repeat: null until loaded, or when the step 9 database update hasn't been run (then the section stays hidden).
  const [songs, setSongs] = useState<Song[] | null>(null);

  // Highlights come from albums (step 2 database update); hidden when that hasn't run.
  const [albums, setAlbums] = useState<Album[] | null>(null);
  // When this phone last looked at the nest's moments, for the ring around the child's photo.
  const [seenAt, setSeenAt] = useState<string | null>(null);
  const [activityNew, setActivityNew] = useState(false);

  const load = useCallback(async () => {
    if (!child) return;
    listSongs(child.id).then(setSongs).catch(() => setSongs(null));
    listAlbums(child.id).then(setAlbums).catch(() => setAlbums(null));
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
  const highlights = useMemo(() => {
    const byId = new Map(all.map((m) => [m.id, m]));
    return (albums ?? [])
      .map((a) => ({ a, items: (a.item_ids ?? []).map((id) => byId.get(id)).filter((m): m is Milestone => !!m) }))
      .filter((h) => h.items.length > 0);
  }, [albums, all]);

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
  const age = birth ? ageParts(birth, todayISO()) : null;
  // Big age number scales with the screen so two or three digits never get cut off.
  const bigSize = Math.min(112, Math.round(width * 0.26));
  const pairSize = Math.min(100, Math.round(width * 0.21));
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
        {/* Big age, as before (not a widget card) */}
        {age && age.unit.includes(', ') ? (
          // From the first birthday: years and months side by side, both numbers the same big size.
          <View accessibilityLabel={`${age.big} ${age.unit} with ${child.name}`}>
            <View style={s.heroPairs}>
              <View style={{ alignSelf: 'center' }}>
                <NewRing size={avatarSize} active={fresh.length > 0} onPress={openFresh} label={`${fresh.length} new ${fresh.length === 1 ? 'moment' : 'moments'}. Tap to see.`}>
                  <ChildAvatar child={child} size={avatarSize} />
                </NewRing>
              </View>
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
            <Text accessibilityRole="header" style={s.heroName} numberOfLines={2}>with {child.name}</Text>
            {birth ? <Text style={s.small}>born {formatDate(birth)}</Text> : null}
          </View>
        ) : (
        <View style={s.hero}>
          <View style={{ alignSelf: 'center' }}>
            <NewRing size={avatarSize} active={fresh.length > 0} onPress={openFresh} label={`${fresh.length} new ${fresh.length === 1 ? 'moment' : 'moments'}. Tap to see.`}>
                  <ChildAvatar child={child} size={avatarSize} />
                </NewRing>
          </View>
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
                <Text accessibilityRole="header" style={s.heroName} numberOfLines={2}>with {child.name}</Text>
                {birth ? <Text style={s.small}>born {formatDate(birth)}</Text> : null}
              </View>
            </>
          ) : (
            <Text accessibilityRole="header" style={[s.heroName, { fontSize: 40, lineHeight: 44 }]}>{child.name}’s moments</Text>
          )}
        </View>
        )}

        <View style={[s.stats, lift(mode)]}>
          <View style={s.stat}>
            <Text style={s.statNum}>{all.length}</Text>
            <Text style={s.statLabel}>{all.length === 1 ? 'moment' : 'moments'}</Text>
          </View>
          <View style={[s.stat, s.statDivided]}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
              <HeartIcon size={14} filled />
              <Text style={s.statNum}>{hearts}</Text>
            </View>
            <Text style={s.statLabel}>{hearts === 1 ? 'heart' : 'hearts'}</Text>
          </View>
          <View style={[s.stat, s.statDivided]}>
            <Text style={s.statNum}>{songs?.length ?? 0}</Text>
            <Text style={s.statLabel}>{songs?.length === 1 ? 'song' : 'songs'}</Text>
          </View>
        </View>

        {/* Highlights: albums as saved circles */}
        {albums !== null && (highlights.length || editor) ? (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6, paddingTop: 16, paddingBottom: 2 }}>
            {highlights.map(({ a, items: list }) => {
              const cover = list.find((m) => m.media_type === 'photo' && m.media_url) ?? list[0];
              return (
                <HighlightCircle key={a.id} label={a.title} accessibilityLabel={`${a.title}, ${list.length} ${list.length === 1 ? 'moment' : 'moments'}`} onPress={() => openViewer(list, 0, a.title)}>
                  <MediaThumb m={cover} style={{ width: '100%', height: '100%' }} iconSize={20} />
                </HighlightCircle>
              );
            })}
            <HighlightCircle label={highlights.length ? 'All albums' : 'New'} accessibilityLabel={highlights.length ? 'All albums' : 'Make a highlight from an album'} onPress={() => router.push('/albums')}>
              <Text style={s.highlightPlus}>{highlights.length ? '…' : '+'}</Text>
            </HighlightCircle>
          </ScrollView>
        ) : null}

        {/* On this day, like the widget */}
        {flashbacks.length ? (
          <View style={{ marginTop: 12, gap: 10 }}>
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
          <View style={{ marginTop: 18 }}>
            <Pressable accessibilityRole="button" accessibilityLabel="See all things to try" onPress={() => router.push('/activities')} style={s.kickerRow}>
              <Text accessibilityRole="header" style={[s.kicker, { marginBottom: 0, flexShrink: 1 }]} numberOfLines={1}>THINGS TO TRY WITH {child.name.toUpperCase()}</Text>
              <Text style={s.seeAll}>See all ›</Text>
            </Pressable>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
              {todaysActivities(birth).map((a) => (
                <Pressable
                  key={a.title}
                  accessibilityRole="button"
                  accessibilityLabel={`${a.title}. ${a.how}`}
                  onPress={() => router.push('/activities')}
                  style={({ pressed }) => [s.activity, lift(mode), pressed && { opacity: 0.85 }]}
                >
                  <Illustration name={a.art} size={76} style={{ height: 88, marginBottom: 8 }} />
                  <Text style={s.suggestTitle} numberOfLines={1}>{a.title}</Text>
                  <Text style={s.small} numberOfLines={3}>{a.how}</Text>
                </Pressable>
              ))}
            </ScrollView>
          </View>
        ) : null}

        {/* Song on repeat: the newest one, or a gentle prompt to add the first */}
        {songs && (songs.length || editor) ? (
          <View style={{ marginTop: 18 }}>
            <Pressable accessibilityRole="button" accessibilityLabel="See all songs on repeat" onPress={() => router.push('/songs')} style={s.kickerRow}>
              <Text accessibilityRole="header" style={[s.kicker, { marginBottom: 0, flexShrink: 1 }]} numberOfLines={1}>ON REPEAT</Text>
              {songs.length ? <Text style={s.seeAll}>{songs.length > 1 ? `All ${songs.length} songs ›` : 'See all ›'}</Text> : null}
            </Pressable>
            {songs.length ? (
              <SongCard
                title={songs[0].title}
                artist={songs[0].artist}
                artworkUrl={songs[0].artwork_url}
                previewUrl={songs[0].preview_url}
                kicker={songAge(songs[0].heard_on, child.birthdate, child.name, formatDate(songs[0].heard_on)).toUpperCase()}
                onPress={() => router.push('/songs')}
              />
            ) : (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Add the song ${child.name} loves right now`}
                onPress={() => router.push({ pathname: '/song/[id]', params: { id: 'new' } })}
                style={({ pressed }) => [s.songPrompt, lift(mode), pressed && { opacity: 0.85 }]}
              >
                <View style={s.songPromptIcon}><MusicIcon size={22} color={BRAND_CORAL} /></View>
                <View style={{ flex: 1 }}>
                  <Text style={s.suggestTitle}>What’s {child.name} listening to?</Text>
                  <Text style={s.small}>Save the song on repeat at this age.</Text>
                </View>
              </Pressable>
            )}
          </View>
        ) : null}

        {/* More from this day, after Things to try */}
        {flashbacks.length > 1 ? (
          <View style={{ marginTop: 14 }}>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 10 }}>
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
          <View style={{ marginTop: 18 }}>
            <Text accessibilityRole="header" style={s.kicker}>COMING UP FOR {child.name.toUpperCase()}</Text>
            <View style={s.suggestWrap}>
              {suggestions.map((u) => (
                <Pressable
                  key={u.title}
                  accessibilityRole="button"
                  accessibilityLabel={`Log ${u.title}, ${u.hint}`}
                  onPress={() => router.push({ pathname: '/add', params: { title: u.title, category: u.category } })}
                  style={({ pressed }) => [s.suggest, lift(mode), pressed && { opacity: 0.85 }]}
                >
                  <Text style={s.suggestTitle}>{u.title}</Text>
                  <Text style={s.small}>{u.hint}</Text>
                </Pressable>
              ))}
            </View>
          </View>
        ) : null}

        {/* Moments */}
        <Text accessibilityRole="header" style={s.h2}>Moments</Text>
        {editor && drafts.length ? (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, marginBottom: 12 }}>
            {drafts.map((d) => (
              <Pressable
                key={d.id}
                accessibilityRole="button"
                accessibilityLabel={`Draft: ${d.title || 'untitled moment'}. Tap to finish it.`}
                onPress={() => router.push({ pathname: '/add', params: { draft: d.id } })}
                style={({ pressed }) => [s.draft, pressed && { opacity: 0.8 }]}
              >
                <View style={s.draftThumb}>
                  {d.media?.type === 'photo' ? <Image source={{ uri: d.media.uri }} style={{ width: '100%', height: '100%' }} contentFit="cover" /> : null}
                </View>
                <View style={{ flexShrink: 1 }}>
                  <Text style={s.suggestTitle} numberOfLines={1}>{d.title || 'Untitled moment'}</Text>
                  <Text style={s.small}>Draft · tap to finish</Text>
                </View>
              </Pressable>
            ))}
          </ScrollView>
        ) : null}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.filters}>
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
                style={[s.filter, !on && lift(mode), on && { backgroundColor: colors.ink }]}
              >
                {c === 'All' ? null : <View style={[s.dot, { backgroundColor: categoryColor(c).fill }]} />}
                <Text style={[s.filterText, on && { color: colors.cream }]}>{c}</Text>
              </Pressable>
            );
          })}
        </ScrollView>

        <ErrorText>{error}</ErrorText>

        {items === null ? (
          error ? null : <MomentGridSkeleton />
        ) : visible.length === 0 ? (
          <FadeIn style={[s.empty, lift(mode)]}>
            <Illustration name="camera" size={96} tinted={false} />
            <Text style={s.emptyTitle}>{filter === 'All' ? 'No moments yet' : `Nothing in ${filter} yet`}</Text>
            <Text style={[s.small, { textAlign: 'center', fontSize: 14 }]}>
              {editor ? 'Tap the + button to add a photo or video and the story behind it.' : 'New moments will show up here when they’re added.'}
            </Text>
            {filter === 'All' && editor && <PrimaryButton label="Add the first one" onPress={() => router.push('/add')} style={{ marginTop: 8, alignSelf: 'stretch' }} />}
          </FadeIn>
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
                <View style={s.nextCircle}>
                  <Text style={s.nextPlus}>+</Text>
                </View>
                <Text style={s.nextText}>Add a moment</Text>
              </PressableScale>
            )}
          </View>
        )}
      </ScrollView>
      <BottomBar active="timeline" />
      {/* Soft fade under the floating buttons so scrolled content doesn't show through behind them */}
      <LinearGradient
        pointerEvents="none"
        colors={[colors.cream, colors.cream, `${colors.cream}00`]}
        locations={[0, 0.6, 1]}
        style={{ position: 'absolute', top: 0, left: 0, right: 0, height: insets.top + 64 }}
      />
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
  newDot: { position: 'absolute', top: 8, right: 8, width: 9, height: 9, borderRadius: 5, backgroundColor: BRAND_CORAL, borderWidth: 1.5, borderColor: colors.cream },
  highlightPlus: { ...fonts.display, fontSize: 26, color: colors.muted },
  hero: { flexDirection: 'row', alignItems: 'flex-end', gap: 10 },
  bigNum: { ...fonts.display, ...tabular, color: colors.ink, letterSpacing: -2, paddingRight: 4, includeFontPadding: false },
  heroPairs: { flexDirection: 'row', alignItems: 'flex-end', gap: 12 },
  heroPair: { flexDirection: 'row', alignItems: 'flex-end', gap: 4, flexShrink: 1 },
  heroLabel: { ...fonts.bodyBold, fontSize: 16, color: colors.muted },
  heroName: { ...fonts.display, fontSize: 26, lineHeight: 30, color: colors.ink },
  stats: { flexDirection: 'row', marginTop: 12, marginBottom: 4, paddingVertical: 12, borderRadius: radius.md, backgroundColor: colors.paper },
  stat: { flex: 1, paddingHorizontal: 16, gap: 1 },
  statDivided: { borderLeftWidth: StyleSheet.hairlineWidth, borderLeftColor: colors.line },
  statNum: { ...fonts.display, ...tabular, fontSize: 20, letterSpacing: -0.3, color: colors.ink },
  statLabel: { ...fonts.body, fontSize: 12, color: colors.muted },
  kicker: { ...fonts.bodyBold, fontSize: 11.5, letterSpacing: 0.6, color: colors.muted, marginBottom: 8, marginLeft: 2 },
  small: { ...fonts.body, fontSize: 12.5, color: colors.muted, lineHeight: 17 },
  h2: { ...fonts.display, fontSize: 22, letterSpacing: -0.3, color: colors.ink, marginTop: 22 },
  filters: { gap: 8, paddingVertical: 12 },
  filter: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 14, minHeight: 36, borderRadius: radius.pill, backgroundColor: colors.paper },
  dot: { width: 8, height: 8, borderRadius: 4 },
  filterText: { ...fonts.bodyBold, fontSize: 13.5, color: colors.ink },
  // alignItems flex-start: with the default stretch, Yoga gives aspect-ratio tiles zero height in a wrapping row.
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, justifyContent: 'space-between', alignItems: 'flex-start' },
  tileBig: { width: '100%', aspectRatio: 1.35 },
  tile: { width: '48.4%', aspectRatio: 0.9, borderRadius: radius.md },
  next: { alignItems: 'center', justifyContent: 'center', gap: 8, backgroundColor: colors.paper, borderRadius: radius.md },
  nextCircle: { width: 52, height: 52, borderRadius: 26, backgroundColor: BRAND_CORAL, alignItems: 'center', justifyContent: 'center' },
  nextPlus: { ...fonts.body, fontSize: 32, lineHeight: 36, color: '#FFFFFF' },
  nextText: { ...fonts.bodyBold, fontSize: 14, color: colors.ink },
  draft: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 8, paddingRight: 16, maxWidth: 260, borderRadius: 18, backgroundColor: colors.paper, borderWidth: 1.5, borderStyle: 'dashed', borderColor: colors.line },
  draftThumb: { width: 44, height: 44, borderRadius: 12, overflow: 'hidden', backgroundColor: colors.paperWarm },
  kickerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8, minHeight: 28 },
  seeAll: { ...fonts.bodyBold, fontSize: 13, color: BRAND_CORAL },
  activity: { width: 190, padding: 12, borderRadius: radius.md, backgroundColor: colors.paper, gap: 3 },
  suggestWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  suggest: { width: '48%', flexGrow: 1, minHeight: 64, padding: 12, borderRadius: radius.md, backgroundColor: colors.paper, gap: 2 },
  suggestTitle: { ...fonts.bodyBold, fontSize: 15, color: colors.ink },
  songPrompt: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderRadius: radius.md, backgroundColor: colors.paper },
  songPromptIcon: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.peach, alignItems: 'center', justifyContent: 'center' },
  empty: { alignItems: 'center', padding: 24, gap: 8, borderRadius: radius.lg, backgroundColor: colors.paper },
  emptyTitle: { ...fonts.display, fontSize: 22, color: colors.ink },
}));
