import { router, useLocalSearchParams } from 'expo-router';
import { success } from '../../lib/haptics';
import { useEffect, useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { Dialog } from '../../lib/dialog';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BackIcon, SearchIcon } from '../../components/Icons';
import { SamplePlayButton, SongArt, SongCard } from '../../components/SongCard';
import { DateField, ErrorText, Field, Label, PrimaryButton, SecondaryButton } from '../../components/ui';
import { useApp } from '../../lib/AppContext';
import { deleteSong, getSong, saveSong, type SongInput } from '../../lib/data';
import { formatDate, fromISODate, todayISO } from '../../lib/dates';
import { searchSongs, type SongMatch } from '../../lib/songSearch';
import { songAge } from '../../lib/songs';
import { fonts, lift } from '../../theme';
import { makeStyles, useTheme } from '../../lib/ThemeContext';

const EMPTY: SongInput = { title: '', artist: '', heard_on: todayISO(), note: '', artwork_url: null, preview_url: null, link_url: null };

/** Add or change a song on repeat: search for it (or type it in), say when, and why it stuck. */
export default function SongEditor() {
  const s = useStyles();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const { child } = useApp();
  const { id } = useLocalSearchParams<{ id: string }>();
  const isNew = id === 'new';
  const [song, setSong] = useState<SongInput>(EMPTY);
  const [loading, setLoading] = useState(!isNew);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  // Search
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<SongMatch[]>([]);
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState('');
  const [typing, setTyping] = useState(false); // typing it in by hand instead of searching
  const picked = !!song.title.trim();

  useEffect(() => {
    if (isNew || !id) return;
    getSong(id)
      .then((g) => {
        if (g) setSong({ title: g.title, artist: g.artist, heard_on: g.heard_on, note: g.note, artwork_url: g.artwork_url, preview_url: g.preview_url, link_url: g.link_url });
      })
      .catch((e) => setError(e instanceof Error ? e.message : 'Could not load this song.'))
      .finally(() => setLoading(false));
  }, [id, isNew]);

  function changeQuery(text: string) {
    setQuery(text);
    setSearchError('');
    const short = text.trim().length < 2;
    setSearching(!short);
    if (short) setResults([]);
  }

  // Search as they type, after a short pause.
  useEffect(() => {
    const q = query.trim();
    if (q.length < 2) return;
    const ctrl = new AbortController();
    const t = setTimeout(() => {
      searchSongs(q, ctrl.signal)
        .then((r) => {
          setResults(r);
          setSearching(false);
        })
        .catch((e) => {
          if (ctrl.signal.aborted) return;
          setSearching(false);
          setSearchError(e instanceof Error && e.message.includes('type the song') ? e.message : 'Couldn’t search right now. Check your connection, or type the song in yourself.');
        });
    }, 350);
    return () => {
      clearTimeout(t);
      ctrl.abort();
    };
  }, [query]);

  if (!child) return null;

  function pick(m: SongMatch) {
    setSong((x) => ({ ...x, title: m.title, artist: m.artist, artwork_url: m.artwork_url, preview_url: m.preview_url, link_url: m.link_url }));
    changeQuery('');
  }

  function changeSong() {
    setSong((x) => ({ ...x, title: '', artist: '', artwork_url: null, preview_url: null, link_url: null }));
    setTyping(false);
  }

  async function save() {
    if (!song.title.trim()) {
      setError('Add the song’s name first.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      await saveSong(child!.id, isNew ? null : id, { ...song, title: song.title.trim(), artist: song.artist.trim(), note: song.note.trim() });
      success();
      router.back();
    } catch (e) {
      setError(
        e instanceof Error && /relation .*songs|does not exist|schema cache/i.test(e.message)
          ? 'Songs need a one-time database update (step 9). Run 009_songs.sql in Supabase.'
          : e instanceof Error ? e.message : 'Could not save the song.',
      );
      setBusy(false);
    }
  }

  function remove() {
    Dialog.alert('Delete this song?', 'It can’t be brought back.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            await deleteSong(id);
            router.back();
          } catch (e) {
            setError(e instanceof Error ? e.message : 'Could not remove the song.');
          }
        },
      },
    ]);
  }

  const when = songAge(song.heard_on, child.birthdate, child.name, formatDate(song.heard_on));

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: colors.cream }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 18, paddingTop: insets.top + 8, paddingBottom: insets.bottom + 28, gap: 14 }}>
        <View style={s.top}>
          <Pressable accessibilityRole="button" accessibilityLabel="Back" onPress={() => router.back()} style={s.back}>
            <BackIcon />
          </Pressable>
          <Text accessibilityRole="header" style={s.h1}>{isNew ? 'Add a song' : 'Edit song'}</Text>
        </View>

        {loading ? <ActivityIndicator color={colors.sage} style={{ marginTop: 24 }} /> : (
          <>
            {picked && !typing ? (
              <View style={{ gap: 8 }}>
                <Label>The song</Label>
                <SongCard title={song.title} artist={song.artist} artworkUrl={song.artwork_url} previewUrl={song.preview_url} kicker={when.toUpperCase()} />
                <Pressable accessibilityRole="button" onPress={changeSong} hitSlop={8} style={{ alignSelf: 'flex-start' }}>
                  <Text style={s.link}>Pick a different song</Text>
                </Pressable>
              </View>
            ) : typing ? (
              <View style={{ gap: 12 }}>
                <Field label="Song name" value={song.title} onChangeText={(title) => setSong((x) => ({ ...x, title }))} placeholder="Twinkle Twinkle Little Star" autoFocus />
                <Field label="Who sings it (optional)" value={song.artist} onChangeText={(artist) => setSong((x) => ({ ...x, artist }))} placeholder="Or “Grandma, every night”" />
                <Pressable accessibilityRole="button" onPress={() => setTyping(false)} hitSlop={8} style={{ alignSelf: 'flex-start' }}>
                  <Text style={s.link}>Search for it instead</Text>
                </Pressable>
              </View>
            ) : (
              <View style={{ gap: 8 }}>
                <Label>Find the song</Label>
                <View style={s.searchBox}>
                  <SearchIcon size={18} color={colors.muted} />
                  <TextInput
                    accessibilityLabel="Search for a song"
                    value={query}
                    onChangeText={changeQuery}
                    placeholder="Song name or artist"
                    placeholderTextColor="#8A8FA3"
                    autoFocus={isNew}
                    autoCorrect={false}
                    returnKeyType="search"
                    style={s.searchInput}
                  />
                  {searching ? <ActivityIndicator color={colors.muted} /> : null}
                </View>
                <ErrorText>{searchError}</ErrorText>
                {results.map((m) => (
                  <Pressable
                    key={m.id}
                    accessibilityRole="button"
                    accessibilityLabel={`Choose ${m.title} by ${m.artist}`}
                    onPress={() => pick(m)}
                    style={({ pressed }) => [s.result, pressed && { opacity: 0.8 }]}
                  >
                    <SongArt url={m.artwork_url} size={48} radius={10} />
                    <View style={{ flex: 1 }}>
                      <Text style={s.resultTitle} numberOfLines={1}>{m.title}</Text>
                      <Text style={s.resultSub} numberOfLines={1}>{m.artist}{m.album ? ` · ${m.album}` : ''}</Text>
                    </View>
                    {m.preview_url ? <SamplePlayButton url={m.preview_url} title={m.title} size={36} /> : null}
                  </Pressable>
                ))}
                {query.trim().length >= 2 && !searching && !searchError && results.length === 0 ? (
                  <Text style={s.hint}>Nothing found. Try fewer words, or type it in yourself.</Text>
                ) : null}
                <Pressable
                  accessibilityRole="button"
                  onPress={() => {
                    setSong((x) => ({ ...x, title: query.trim(), artwork_url: null, preview_url: null, link_url: null }));
                    setTyping(true);
                  }}
                  hitSlop={8}
                  style={{ alignSelf: 'flex-start' }}
                >
                  <Text style={s.link}>A made-up song or lullaby? Type it in</Text>
                </Pressable>
              </View>
            )}

            <DateField
              label={`When it was on repeat · ${when.toLowerCase()}`}
              value={song.heard_on}
              onChange={(heard_on) => setSong((x) => ({ ...x, heard_on }))}
              maximumDate={fromISODate(todayISO())}
            />
            <Field
              label="Why it stuck (optional)"
              value={song.note}
              onChangeText={(note) => setSong((x) => ({ ...x, note }))}
              placeholder={`The only thing that calmed ${child.name} in the car. We sang it every night.`}
              multiline
              maxLength={2000}
            />
            <ErrorText>{error}</ErrorText>
            <PrimaryButton label={isNew ? 'Save song' : 'Save changes'} onPress={save} busy={busy} disabled={!song.title.trim()} />
            {!isNew ? <SecondaryButton label="Delete song" color={colors.danger} onPress={remove} /> : null}
            <Text style={s.fine}>Song details and samples come from Apple Music. Nothing is shared outside your nest.</Text>
          </>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const useStyles = makeStyles((colors, mode) => ({
  top: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  back: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.paperWarm, alignItems: 'center', justifyContent: 'center' },
  h1: { flex: 1, ...fonts.display, fontSize: 26, color: colors.ink },
  hint: { ...fonts.body, fontSize: 13, color: colors.muted, lineHeight: 19 },
  fine: { ...fonts.body, fontSize: 12, color: colors.muted, lineHeight: 17, textAlign: 'center' },
  link: { ...fonts.bodyBold, fontSize: 14, color: colors.sageDark },
  searchBox: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 50, paddingHorizontal: 14, borderRadius: 16, borderWidth: 1.5, borderColor: colors.line, backgroundColor: colors.paper },
  searchInput: { flex: 1, ...fonts.body, fontSize: 16, color: colors.ink, paddingVertical: 10 },
  result: { ...lift(mode), flexDirection: 'row', alignItems: 'center', gap: 12, padding: 10, borderRadius: 16, backgroundColor: colors.paper },
  resultTitle: { ...fonts.bodyBold, fontSize: 15, color: colors.ink },
  resultSub: { ...fonts.body, fontSize: 13, color: colors.muted },
}));
