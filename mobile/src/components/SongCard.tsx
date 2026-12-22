import { setAudioModeAsync, useAudioPlayer, useAudioPlayerStatus } from 'expo-audio';
import { Image } from 'expo-image';
import { useEffect } from 'react';
import { Linking, Pressable, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { fonts, lift } from '../theme';
import { makeStyles, useTheme } from '../lib/ThemeContext';
import type { Bold } from '../themes';
import { MusicIcon, PauseIcon, PlayIcon } from './Icons';
import { SecondaryButton } from './ui';

/** The warm orange used for small labels and links across the app (readable in every color scheme). */

/** Square cover art, or a soft tile with a music note when there is none. */
export function SongArt({ url, size, radius = 14 }: { url: string | null; size: number; radius?: number }) {
  const { colors } = useTheme();
  return (
    <View style={{ width: size, height: size, borderRadius: radius, overflow: 'hidden', backgroundColor: colors.paperWarm, alignItems: 'center', justifyContent: 'center' }}>
      {url ? (
        <Image source={{ uri: url }} style={{ width: '100%', height: '100%' }} contentFit="cover" transition={150} accessibilityIgnoresInvertColors />
      ) : (
        <MusicIcon size={Math.round(size * 0.42)} color={colors.muted} />
      )}
    </View>
  );
}

/** Round play / pause button for a song's 30-second sample. Plays even with the silent switch on. */
export function SamplePlayButton({ url, title, size = 44 }: { url: string; title: string; size?: number }) {
  const s = useStyles();
  const { colors } = useTheme();
  const player = useAudioPlayer(url, { updateInterval: 500 });
  const status = useAudioPlayerStatus(player);

  useEffect(() => {
    if (status.didJustFinish) {
      player.pause();
      player.seekTo(0);
    }
  }, [status.didJustFinish, player]);

  async function toggle() {
    if (status.playing) {
      player.pause();
      return;
    }
    await setAudioModeAsync({ playsInSilentMode: true, allowsRecording: false }).catch(() => {});
    player.play();
  }

  const progress = status.duration > 0 ? Math.min(1, status.currentTime / status.duration) : 0;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={status.playing ? `Pause ${title}` : `Play a sample of ${title}`}
      onPress={toggle}
      hitSlop={6}
      style={({ pressed }) => [s.play, { width: size, height: size, borderRadius: size / 2 }, pressed && { opacity: 0.85 }]}
    >
      {status.playing ? <PauseIcon size={size * 0.4} color={colors.onCoral} /> : <View style={{ marginLeft: 2 }}><PlayIcon size={size * 0.46} color={colors.onCoral} /></View>}
      {status.playing || progress > 0 ? <View style={[s.ring, { width: `${progress * 100}%` }]} /> : null}
    </Pressable>
  );
}

/** A song in a list: cover, name, artist, when, the note, and a sample button. */
export function SongCard({
  title,
  artist,
  artworkUrl,
  previewUrl,
  linkUrl,
  showLinks,
  onEdit,
  onDelete,
  kicker,
  note,
  onPress,
  tone,
  style,
}: {
  title: string;
  artist: string;
  artworkUrl: string | null;
  previewUrl: string | null;
  linkUrl?: string | null;
  /** Show the Apple Music and Spotify buttons. */
  showLinks?: boolean;
  /** Parents only: shows an Edit button. */
  onEdit?: () => void;
  /** Parents only: shows a Delete button. */
  onDelete?: () => void;
  kicker?: string;
  note?: string;
  onPress?: () => void;
  /** Fill the card with one of the bright brand colors (Home). */
  tone?: Bold;
  style?: StyleProp<ViewStyle>;
}) {
  const s = useStyles();
  const { colors } = useTheme();
  // Listen links: Apple Music goes to the exact song when we have it; Spotify opens a search for it.
  const query = [title, artist].filter(Boolean).join(' ');
  return (
    <Pressable
      accessibilityRole={onPress ? 'button' : undefined}
      accessibilityLabel={`${kicker ? `${kicker}. ` : ''}${title}${artist ? ` by ${artist}` : ''}`}
      onPress={onPress}
      disabled={!onPress}
      style={({ pressed }) => [s.card, tone && { backgroundColor: tone.fill, boxShadow: 'none' }, pressed && { opacity: 0.9 }, style]}
    >
      <View style={s.row}>
        <SongArt url={artworkUrl} size={64} />
        <View style={{ flex: 1, gap: 2 }}>
          {kicker ? <Text style={[s.kicker, tone && { color: tone.on }]} numberOfLines={1}>{kicker}</Text> : null}
          <Text style={[s.title, tone && { color: tone.on }]} numberOfLines={2}>{title}</Text>
          {artist ? <Text style={[s.artist, tone && { color: tone.on }]} numberOfLines={1}>{artist}</Text> : null}
        </View>
        {previewUrl ? <SamplePlayButton url={previewUrl} title={title} /> : null}
      </View>
      {note ? <Text style={s.note}>{note}</Text> : null}
      {showLinks ? (
        <View style={s.links}>
          {showLinks ? (
          <>
          <Pressable
            accessibilityRole="link"
            accessibilityLabel={`Open ${title} in Apple Music`}
            onPress={() => Linking.openURL(linkUrl || `https://music.apple.com/us/search?term=${encodeURIComponent(query)}`)}
            style={({ pressed }) => [s.linkPill, pressed && { opacity: 0.7 }]}
          >
            <Text style={s.link}>Apple Music</Text>
          </Pressable>
          <Pressable
            accessibilityRole="link"
            accessibilityLabel={`Find ${title} on Spotify`}
            onPress={() => Linking.openURL(`https://open.spotify.com/search/${encodeURIComponent(query)}`)}
            style={({ pressed }) => [s.linkPill, pressed && { opacity: 0.7 }]}
          >
            <Text style={s.link}>Spotify</Text>
          </Pressable>
          </>
          ) : null}
        </View>
      ) : null}
      {onEdit || onDelete ? (
        // Same buttons as on a moment: outlined Edit, and Delete in red.
        <View style={s.actions}>
          {onEdit ? <SecondaryButton label="Edit" onPress={onEdit} style={{ flex: 1, height: 44 }} /> : null}
          {onDelete ? <SecondaryButton label="Delete" onPress={onDelete} color={colors.danger} style={{ flex: 1, height: 44 }} /> : null}
        </View>
      ) : null}
    </Pressable>
  );
}

const useStyles = makeStyles((colors, mode) => ({
  card: { ...lift(mode), padding: 14, borderRadius: 22, backgroundColor: colors.paper, gap: 10 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  kicker: { ...fonts.bodyBold, fontSize: 11.5, letterSpacing: 0.4, color: colors.sageDark },
  title: { ...fonts.heading, fontSize: 17, color: colors.ink, lineHeight: 21 },
  artist: { ...fonts.body, fontSize: 14, color: colors.muted },
  note: { ...fonts.body, fontSize: 14.5, color: colors.ink, lineHeight: 21 },
  links: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  actions: { flexDirection: 'row', gap: 10, marginTop: 2 },
  linkPill: { minHeight: 34, paddingHorizontal: 14, borderRadius: 17, backgroundColor: colors.paperWarm, justifyContent: 'center' },
  link: { ...fonts.bodyBold, fontSize: 13, color: colors.ink },
  play: { backgroundColor: colors.coral, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  ring: { position: 'absolute', left: 0, bottom: 0, height: 3, backgroundColor: 'rgba(255,255,255,0.8)' },
}));
