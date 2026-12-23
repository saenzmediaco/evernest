import { Image } from 'expo-image';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import type { Milestone } from '../lib/data';
import { makeStyles, useTheme } from '../lib/ThemeContext';
import { MicIcon, PhotoIcon, PlayIcon } from './Icons';
import { VideoStillImage } from './VideoFrame';

/** Square-ish preview of a milestone's photo, or a still from its video, or a soft tile for text-only entries. */
export function MediaThumb({
  m,
  style,
  iconSize = 30,
  toneOverride,
}: {
  m: Milestone;
  style?: StyleProp<ViewStyle>;
  iconSize?: number;
  toneOverride?: string;
}) {
  const s = useStyles();
  const { toneFor, colors } = useTheme();
  const tone = toneOverride ?? toneFor(m.id);
  const isPhoto = m.media_type === 'photo' && !!m.media_url;
  return (
    <View style={[s.box, { backgroundColor: tone }, style]}>
      {isPhoto ? (
        <Image
          source={{ uri: m.media_url!, cacheKey: m.media_path ?? undefined }}
          style={StyleSheet.absoluteFill}
          contentFit="cover"
          transition={150}
          accessibilityIgnoresInvertColors
        />
      ) : m.media_type === 'video' ? (
        <>
          <VideoStillImage videoKey={m.media_path} uri={m.media_url} />
          <View style={s.play}>
            <PlayIcon size={iconSize * 0.7} />
          </View>
        </>
      ) : m.voice_path ? (
        // A voice note with no photo: a mic and a little sound wave, so the card doesn't look empty.
        <View style={s.voice} accessibilityLabel="Voice note">
          <View style={[s.micCircle, { width: iconSize * 2.2, height: iconSize * 2.2, borderRadius: iconSize * 1.1, backgroundColor: colors.ink + '14' }]}>
            <MicIcon size={iconSize} color={colors.ink} />
          </View>
          <View style={s.wave}>
            {waveFor(m.id).map((h, i) => (
              <View key={i} style={[s.bar, { height: Math.round(iconSize * 0.9 * h), backgroundColor: colors.ink + '59' }]} />
            ))}
          </View>
        </View>
      ) : (
        <PhotoIcon size={iconSize} />
      )}
    </View>
  );
}

/** Bar heights (0.3 to 1) for a sound wave that stays the same for each moment. */
function waveFor(id: string): number[] {
  let h = 0;
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) >>> 0;
  return Array.from({ length: 9 }, (_, i) => {
    h = (h * 1103515245 + 12345) >>> 0;
    const edge = 1 - Math.abs(i - 4) / 6;
    return Math.max(0.3, Math.min(1, edge * (0.55 + ((h >>> 8) % 100) / 220)));
  });
}

const useStyles = makeStyles(() => ({
  box: { overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
  voice: { alignItems: 'center', justifyContent: 'center', gap: 12 },
  micCircle: { alignItems: 'center', justifyContent: 'center' },
  wave: { flexDirection: 'row', alignItems: 'center', gap: 3, height: 30 },
  bar: { width: 3, borderRadius: 2 },
  play: { width: 44, height: 44, borderRadius: 22, backgroundColor: 'rgba(59,53,48,.55)', alignItems: 'center', justifyContent: 'center', paddingLeft: 3 },
}));

