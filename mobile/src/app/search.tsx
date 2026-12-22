import { router, useLocalSearchParams } from 'expo-router';
import { EmptyState } from '../components/EmptyState';
import { ListSkeleton } from '../components/Skeleton';
import { useEffect, useMemo, useRef, useState } from 'react';
import { FlatList, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BackIcon, SearchIcon } from '../components/Icons';
import { MomentRow } from '../components/MomentRow';
import { ErrorText } from '../components/ui';
import { useApp } from '../lib/AppContext';
import { type Album, CATEGORIES, listAlbums, listPeople, type Milestone, type Person, searchMemories, type SearchFilters } from '../lib/data';
import { toISODate } from '../lib/dates';
import { fonts, raised } from '../theme';
import { makeStyles, useTheme } from '../lib/ThemeContext';

type When = 'any' | 'month' | '3months' | 'year' | 'lastyear';
const WHEN: [When, string][] = [
  ['any', 'Any time'],
  ['month', 'This month'],
  ['3months', 'Last 3 months'],
  ['year', 'This year'],
  ['lastyear', 'Last year'],
];

function range(when: When): { from: string | null; to: string | null } {
  const now = new Date();
  const y = now.getFullYear();
  if (when === 'month') return { from: toISODate(new Date(y, now.getMonth(), 1)), to: null };
  if (when === '3months') return { from: toISODate(new Date(y, now.getMonth() - 2, 1)), to: null };
  if (when === 'year') return { from: `${y}-01-01`, to: null };
  if (when === 'lastyear') return { from: `${y - 1}-01-01`, to: `${y - 1}-12-31` };
  return { from: null, to: null };
}

/** A sentence that reads like a question goes to Ask; plain words stay a search. */
function looksLikeQuestion(text: string) {
  const t = text.trim().toLowerCase();
  return t.endsWith('?') || /^(who|what|when|where|why|how|which|did|does|do|is|was|has|have|can|tell|write|show|find me|summarize|list)\b/.test(t);
}

/** Search or ask: find any moment by words, time, kind, person or album, or ask a question about them. */
export default function Search() {
  const s = useStyles();
  const { colors, categoryColor } = useTheme();
  const insets = useSafeAreaInsets();
  const { child, userId } = useApp();
  const params = useLocalSearchParams<{ person?: string; album?: string; q?: string }>();
  const [q, setQ] = useState(typeof params.q === 'string' ? params.q : '');
  const [when, setWhen] = useState<When>('any');
  const [category, setCategory] = useState<string | null>(null);
  const [personId, setPersonId] = useState<string | null>(typeof params.person === 'string' ? params.person : null);
  const [albumId, setAlbumId] = useState<string | null>(typeof params.album === 'string' ? params.album : null);
  const [people, setPeople] = useState<Person[]>([]);
  const [albums, setAlbums] = useState<Album[]>([]);
  const [results, setResults] = useState<Milestone[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const seq = useRef(0);

  useEffect(() => {
    if (!child) return;
    listPeople(child.id).then(setPeople).catch(() => {});
    listAlbums(child.id).then(setAlbums).catch(() => {});
  }, [child]);

  const filters = useMemo<SearchFilters>(
    () => ({ q, ...range(when), category, personId, albumId }),
    [q, when, category, personId, albumId],
  );
  const anything = !!(q.trim() || when !== 'any' || category || personId || albumId);

  // Search a moment after typing stops, and drop answers that arrive out of order.
  useEffect(() => {
    if (!child || !anything) return;
    const mine = ++seq.current;
    const t = setTimeout(async () => {
      setBusy(true);
      setError('');
      try {
        const r = await searchMemories(child.id, filters, userId ?? undefined);
        if (mine === seq.current) setResults(r);
      } catch (e) {
        if (mine === seq.current) setError(e instanceof Error ? e.message : 'Search failed. Please try again.');
      } finally {
        if (mine === seq.current) setBusy(false);
      }
    }, 300);
    return () => clearTimeout(t);
  }, [child, filters, anything, userId]);

  if (!child) return null;
  const shown = anything ? results : null;
  const askIt = (question: string) => question.trim() && router.push({ pathname: '/ask', params: { q: question.trim() } });

  const header = (
    <View style={{ gap: 12, paddingBottom: 8 }}>
      <View style={s.top}>
        <Pressable accessibilityRole="button" accessibilityLabel="Back" onPress={() => router.back()} style={s.back}>
          <BackIcon />
        </Pressable>
        <Text accessibilityRole="header" style={s.h1}>Search or ask</Text>
      </View>
      <TextInput
        accessibilityLabel="Search words"
        value={q}
        onChangeText={setQ}
        placeholder="Search, or ask a question"
        placeholderTextColor={colors.muted}
        returnKeyType="search"
        onSubmitEditing={() => looksLikeQuestion(q) && askIt(q)}
        autoFocus={!params.person && !params.album}
        clearButtonMode="while-editing"
        style={s.input}
      />
      {q.trim() ? (
        <Pressable accessibilityRole="button" accessibilityLabel={`Ask: ${q.trim()}`} onPress={() => askIt(q)} style={({ pressed }) => [s.askRow, pressed && { opacity: 0.8 }]}>
          <View style={s.askCircle}>
            <SearchIcon size={16} color={colors.onSage} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={s.askTitle} numberOfLines={2}>Ask “{q.trim()}”</Text>
            <Text style={s.askHint}>Get an answer written from {child.name}’s memories</Text>
          </View>
        </Pressable>
      ) : (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6 }} keyboardShouldPersistTaps="handled">
          {[`When did ${child.name} first crawl?`, 'What happened last summer?', `Write a short story about ${child.name}’s first year`].map((ex) => (
            <Pressable key={ex} accessibilityRole="button" onPress={() => askIt(ex)} style={s.example}>
              <Text style={s.exampleText}>{ex}</Text>
            </Pressable>
          ))}
        </ScrollView>
      )}
      <Row label="When">
        {WHEN.map(([k, label]) => (
          <Pill key={k} label={label} on={when === k} onPress={() => setWhen(k)} />
        ))}
      </Row>
      <Row label="Kind">
        {CATEGORIES.map((c) => (
          <Pill key={c} label={c} on={category === c} color={categoryColor(c).fill} onPress={() => setCategory(category === c ? null : c)} />
        ))}
      </Row>
      {people.length > 0 && (
        <Row label="With">
          {people.map((p) => (
            <Pill key={p.id} label={p.name} on={personId === p.id} onPress={() => setPersonId(personId === p.id ? null : p.id)} />
          ))}
        </Row>
      )}
      {albums.length > 0 && (
        <Row label="Album">
          {albums.map((a) => (
            <Pill key={a.id} label={a.title} on={albumId === a.id} onPress={() => setAlbumId(albumId === a.id ? null : a.id)} />
          ))}
        </Row>
      )}
      <ErrorText>{error}</ErrorText>
      {anything && shown && !busy ? (
        <Text style={s.count}>{shown.length === 200 ? 'Showing the newest 200' : `${shown.length} ${shown.length === 1 ? 'moment' : 'moments'}`}</Text>
      ) : null}
    </View>
  );

  return (
    <View style={{ flex: 1, backgroundColor: colors.cream }}>
      <FlatList
        data={shown ?? []}
        keyExtractor={(m) => m.id}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        contentContainerStyle={{ padding: 18, paddingTop: insets.top + 8, paddingBottom: insets.bottom + 24, gap: 10 }}
        ListHeaderComponent={header}
        ListEmptyComponent={
          busy ? (
            <View style={{ marginTop: 30 }}><ListSkeleton /></View>
          ) : !anything ? (
            <Text style={s.hint}>Type to search stories, places, people, family notes and albums, or ask a question like the ones above.</Text>
          ) : shown && !error ? (
            <EmptyState art="peekaboo" title="Nothing found" text="Try fewer words, or clear a filter." />
          ) : undefined
        }
        renderItem={({ item }) => <MomentRow m={item} birth={child.birthdate} />}
      />
    </View>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  const s = useStyles();
  return (
    <View style={{ gap: 6 }}>
      <Text style={s.rowLabel}>{label}</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6 }} keyboardShouldPersistTaps="handled">
        {children}
      </ScrollView>
    </View>
  );
}

function Pill({ label, on, onPress, color }: { label: string; on: boolean; onPress: () => void; color?: string }) {
  const s = useStyles();
  const { colors } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: on }}
      onPress={onPress}
      style={[s.pill, on && { backgroundColor: colors.sage }, !on && color ? { borderColor: color } : null]}
    >
      <Text style={[s.pillText, on && { color: colors.onSage }]}>{label}</Text>
    </Pressable>
  );
}

const useStyles = makeStyles((colors, mode) => ({
  top: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  back: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.paperWarm, alignItems: 'center', justifyContent: 'center' },
  h1: { ...fonts.display, fontSize: 28, color: colors.ink },
  input: { minHeight: 50, paddingHorizontal: 18, borderRadius: 25, borderWidth: 2, borderColor: colors.sage, backgroundColor: colors.paper, ...fonts.body, fontSize: 16, color: colors.ink },
  askRow: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, borderRadius: 18, backgroundColor: colors.paper, borderWidth: 1, borderColor: colors.line },
  askCircle: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.sage, ...raised(colors.sage, mode), alignItems: 'center', justifyContent: 'center' },
  askSpark: { fontSize: 18, color: colors.onSage },
  askTitle: { ...fonts.bodyBold, fontSize: 15, color: colors.ink },
  askHint: { ...fonts.body, fontSize: 12.5, color: colors.muted, marginTop: 1 },
  example: { minHeight: 36, paddingHorizontal: 14, borderRadius: 18, backgroundColor: colors.paper, borderWidth: 1, borderColor: colors.line, justifyContent: 'center' },
  exampleText: { ...fonts.bodySemi, fontSize: 13.5, color: colors.ink },
  rowLabel: { ...fonts.bodyBold, fontSize: 12, color: colors.muted },
  pill: { minHeight: 36, paddingHorizontal: 14, borderRadius: 18, borderWidth: 2, borderColor: 'transparent', backgroundColor: colors.paperWarm, justifyContent: 'center' },
  pillText: { ...fonts.bodyBold, fontSize: 14, color: colors.ink },
  count: { ...fonts.bodySemi, fontSize: 13, color: colors.muted },
  hint: { ...fonts.body, fontSize: 14, color: colors.muted, textAlign: 'center', marginTop: 20, lineHeight: 20 },
  empty: { alignItems: 'center', padding: 20, gap: 4 },
  emptyTitle: { ...fonts.display, fontSize: 20, color: colors.ink },
}));
