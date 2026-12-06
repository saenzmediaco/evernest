import { LinearGradient } from 'expo-linear-gradient';
import { Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import type { Milestone } from '../lib/data';
import { fonts } from '../theme';
import { makeStyles, useTheme } from '../lib/ThemeContext';
import { MediaThumb } from './MediaThumb';
import { MicIcon } from './Icons';

/**
 * A moment as a full photo with its name over a soft dark fade and a small pill label,
 * matching the home screen widgets.
 */
export function PhotoCard({
  m,
  label,
  labelColor,
  labelText,
  kicker,
  titleSize = 15,
  style,
  onPress,
  accessibilityLabel,
  badge,
}: {
  m: Milestone;
  label?: string;
  /** Pill background; defaults to the brand orange. */
  labelColor?: string;
  labelText?: string;
  /** Small line at the top left, like "ON THIS DAY". */
  kicker?: string;
  titleSize?: number;
  style?: StyleProp<ViewStyle>;
  onPress?: () => void;
  accessibilityLabel?: string;
  badge?: string;
}) {
  const s = useStyles();
  const { categoryColor } = useTheme();
  const cc = categoryColor(m.category);
  const hasPhoto = m.media_type === 'photo' && !!m.media_url;
  const light = !hasPhoto && m.media_type !== 'video';
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? m.title}
      onPress={onPress}
      style={({ pressed }) => [s.card, style, pressed && { opacity: 0.88, transform: [{ scale: 0.985 }] }]}
    >
      <MediaThumb m={m} toneOverride={cc.soft} style={StyleSheet.absoluteFill} iconSize={26} />
      {light ? null : (
        <LinearGradient colors={['rgba(0,0,0,0)', 'rgba(0,0,0,0)', 'rgba(0,0,0,0.58)']} locations={[0, 0.4, 1]} style={StyleSheet.absoluteFill} pointerEvents="none" />
      )}
      {kicker ? <Text style={[s.kicker, light && { color: '#EE6A3C' }]}>{kicker}</Text> : null}
      {badge || m.voice_path ? (
        <View style={s.badges}>
          {m.voice_path ? (
            <View style={s.badge} accessibilityLabel="Has a voice note">
              <MicIcon size={12} color="#FFFFFF" />
            </View>
          ) : null}
          {badge ? (
            <View style={s.badge}>
              <Text style={s.badgeText}>{badge}</Text>
            </View>
          ) : null}
        </View>
      ) : null}
      <View style={s.caption}>
        {label ? (
          <View style={[s.pill, { backgroundColor: labelColor ?? '#EE6A3C' }]}>
            <Text style={[s.pillText, { color: labelText ?? '#FFFFFF' }]} numberOfLines={1}>{label.toUpperCase()}</Text>
          </View>
        ) : null}
        <Text style={[s.title, { fontSize: titleSize, lineHeight: Math.round(titleSize * 1.2) }, light && { color: cc.onFill }]} numberOfLines={2}>
          {m.title}
        </Text>
      </View>
    </Pressable>
  );
}

const useStyles = makeStyles(() => ({
  card: { borderRadius: 22, overflow: 'hidden', backgroundColor: '#1D1D1B' },
  kicker: { position: 'absolute', top: 12, left: 14, ...fonts.bodyBold, fontSize: 11, letterSpacing: 0.4, color: '#FFFFFF' },
  badges: { position: 'absolute', top: 10, right: 10, flexDirection: 'row', gap: 5 },
  badge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 10, backgroundColor: 'rgba(0,0,0,0.45)' },
  badgeText: { ...fonts.bodyBold, fontSize: 10, color: '#FFFFFF' },
  caption: { position: 'absolute', left: 12, right: 12, bottom: 11, gap: 4, alignItems: 'flex-start' },
  pill: { paddingHorizontal: 7, paddingVertical: 2.5, borderRadius: 99, maxWidth: '100%' },
  pillText: { ...fonts.display, fontSize: 9.5, letterSpacing: 0.3 },
  title: { ...fonts.bodyBold, color: '#FFFFFF' },
}));
