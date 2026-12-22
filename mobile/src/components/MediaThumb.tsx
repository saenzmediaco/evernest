import { Image } from 'expo-image';
import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import type { Milestone } from '../lib/data';
import { fonts } from '../theme';
import { makeStyles, useTheme } from '../lib/ThemeContext';
import { PhotoIcon, PlayIcon } from './Icons';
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
  const { toneFor } = useTheme();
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
      ) : (
        <PhotoIcon size={iconSize} />
      )}
      {m.media_type === 'video' && (
        <View style={s.badge}>
          <Text style={s.badgeText}>VIDEO</Text>
        </View>
      )}
    </View>
  );
}

const useStyles = makeStyles((colors) => ({
  box: { overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
  play: { width: 44, height: 44, borderRadius: 22, backgroundColor: 'rgba(59,53,48,.55)', alignItems: 'center', justifyContent: 'center', paddingLeft: 3 },
  badge: { position: 'absolute', top: 6, right: 6, paddingHorizontal: 6, paddingVertical: 2, borderRadius: 6, backgroundColor: 'rgba(59,53,48,.75)' },
  badgeText: { color: '#fff', ...fonts.bodyBold, fontSize: 11 },
}));

