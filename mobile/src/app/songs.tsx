import { router, useFocusEffect } from 'expo-router';
import { ListSkeleton } from '../components/Skeleton';
import { useCallback, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { Dialog } from '../lib/dialog';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BackIcon, MusicIcon } from '../components/Icons';
import { SongCard } from '../components/SongCard';
import { ErrorText, PrimaryButton } from '../components/ui';
import { useApp } from '../lib/AppContext';
import { canEdit, deleteSong, listSongs, type Song } from '../lib/data';
import { formatDate } from '../lib/dates';
import { songAge } from '../lib/songs';
import { fonts, lift } from '../theme';
import { makeStyles, useTheme } from '../lib/ThemeContext';

/** Songs on repeat: the song the child loved at each age, newest first. */
export default function Songs() {
  const s = useStyles();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const { child } = useApp();
  const editor = canEdit(child?.role);
  const [songs, setSongs] = useState<Song[] | null>(null);
  const [error, setError] = useState('');

  useFocusEffect(
    useCallback(() => {
      if (!child) return;
      setError('');
      listSongs(child.id)
        .then(setSongs)
        .catch(() => {
          setSongs([]);
          setError('Songs need a one-time database update (step 9). Run 009_songs.sql in Supabase.');
        });
    }, [child]),
  );

  if (!child) return null;
  function remove(song: Song) {
    Dialog.alert('Delete this song?', 'It can’t be brought back.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            await deleteSong(song.id);
            setSongs((list) => (list ?? []).filter((x) => x.id !== song.id));
          } catch (e) {
            setError(e instanceof Error ? e.message : 'Could not delete the song.');
          }
        },
      },
    ]);
  }

  const open = (id: string) => router.push({ pathname: '/song/[id]', params: { id } });

  return (
    <View style={{ flex: 1, backgroundColor: colors.cream }}>
      <ScrollView contentContainerStyle={{ padding: 18, paddingTop: insets.top + 8, paddingBottom: insets.bottom + 28, gap: 12 }}>
        <View style={s.top}>
          <Pressable accessibilityRole="button" accessibilityLabel="Back" onPress={() => router.back()} style={s.back}>
            <BackIcon />
          </Pressable>
          <Text accessibilityRole="header" style={s.h1}>On repeat</Text>
        </View>
        <Text style={s.hint}>The songs {child.name} couldn’t get enough of, and how old they were. One day you’ll hear one in a shop and be right back there.</Text>
        {editor ? <PrimaryButton label="Add a song" onPress={() => open('new')} /> : null}
        <ErrorText>{error}</ErrorText>
        {songs === null ? <View style={{ marginTop: 24 }}><ListSkeleton /></View> : null}

        {songs !== null && !error && songs.length === 0 ? (
          <View style={s.empty}>
            <View style={s.emptyIcon}><MusicIcon size={34} color="#F06455" /></View>
            <Text style={s.emptyTitle}>No songs yet</Text>
            <Text style={[s.hint, { textAlign: 'center' }]}>
              {editor
                ? `What’s the song ${child.name} wants again and again right now? A lullaby, a show tune, the one in the car. Add it so you never forget.`
                : `When ${child.name}’s parents add a song, it will show up here.`}
            </Text>
          </View>
        ) : null}

        {(songs ?? []).map((song, i) => (
          <SongCard
            key={song.id}
            title={song.title}
            artist={song.artist}
            artworkUrl={song.artwork_url}
            previewUrl={song.preview_url}
            linkUrl={song.link_url}
            showLinks
            kicker={(i === 0 ? 'NOW · ' : '') + songAge(song.heard_on, child.birthdate, child.name, formatDate(song.heard_on)).toUpperCase()}
            note={song.note}
            onEdit={editor ? () => open(song.id) : undefined}
            onDelete={editor ? () => remove(song) : undefined}
            style={i === 0 ? s.current : undefined}
          />
        ))}
      </ScrollView>
    </View>
  );
}

const useStyles = makeStyles((colors, mode) => ({
  top: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  back: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.paperWarm, alignItems: 'center', justifyContent: 'center' },
  h1: { flex: 1, ...fonts.display, fontSize: 26, color: colors.ink },
  hint: { ...fonts.body, fontSize: 13, color: colors.muted, lineHeight: 19 },
  current: { borderWidth: 2, borderColor: colors.coral },
  empty: { ...lift(mode), alignItems: 'center', gap: 8, padding: 24, borderRadius: 22, backgroundColor: colors.paper, marginTop: 6 },
  emptyIcon: { width: 72, height: 72, borderRadius: 36, backgroundColor: colors.peach, alignItems: 'center', justifyContent: 'center' },
  emptyTitle: { ...fonts.display, fontSize: 20, color: colors.ink },
}));
