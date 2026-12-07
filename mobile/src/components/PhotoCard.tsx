import { LinearGradient } from 'expo-linear-gradient';
import { Link, router, type Href } from 'expo-router';
import { Animated, Platform, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { tiltTransform, tiltX, useTilt } from '../lib/tilt';
import { Frost } from './Frost';
import type { Milestone } from '../lib/data';
import { fonts, radius } from '../theme';
import { PressableScale } from './Motion';
import { tap } from '../lib/haptics';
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
  kicker,
  titleSize = 15,
  style,
  onPress,
  accessibilityLabel,
  badge,
  href,
  tilt,
  parallax,
}: {
  m: Milestone;
  label?: string;
  /** Pill background; defaults to the brand orange. */
  labelColor?: string;
  /** Older prop, no longer used: labels are now a small dot of color. */
  labelText?: string;
  /** Small line at the top left, like "ON THIS DAY". */
  kicker?: string;
  titleSize?: number;
  style?: StyleProp<ViewStyle>;
  onPress?: () => void;
  accessibilityLabel?: string;
  badge?: string;
  /** Open this screen with the iPhone's zoom transition: the photo grows into the moment (iOS 18 and later). */
  href?: Href;
  /** Leans slightly as the phone tilts, with the photo shifting inside like a window. */
  tilt?: boolean;
  /** Moves the photo up or down inside the card (points) as the page scrolls, so it trails the page a little. */
  parallax?: Animated.AnimatedInterpolation<number>;
}) {
  const s = useStyles();
  const { categoryColor, mode } = useTheme();
  const cc = categoryColor(m.category);
  const hasPhoto = m.media_type === 'photo' && !!m.media_url;
  const light = !hasPhoto && m.media_type !== 'video';
  const zoom = !!href && Platform.OS === 'ios';
  useTilt(!!tilt);
  const flat = StyleSheet.flatten(style) ?? {};
  const r = typeof flat.borderRadius === 'number' ? flat.borderRadius : radius.lg;
  const stacked = (m.extra_count ?? 0) > 0;
  const depth = !!tilt || !!parallax;
  // The photo is drawn a little larger than the card so it can shift inside without showing an edge.
  const photoMove = depth
    ? [
        { scale: 1.22 },
        ...(tilt ? [{ translateX: tiltX.interpolate({ inputRange: [-1, 1], outputRange: [7, -7] }) }] : []),
        ...(parallax ? [{ translateY: parallax }] : []),
      ]
    : null;
  const card = (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? m.title}
      onPress={() => {
        tap();
        // With the zoom transition the surrounding Link opens the moment.
        if (zoom) return;
        if (onPress) onPress();
        else if (href) router.push(href);
      }}
      // Flattened: the zoom Link wraps this in a Slot, which refuses a list of styles.
      style={StyleSheet.flatten([s.card, softShadow(mode), { borderRadius: r, backgroundColor: cc.soft }, s.fill])}
      transformBefore={tilt ? tiltTransform() : undefined}
    >
      {photoMove ? (
        <Animated.View style={[StyleSheet.absoluteFill, { transform: photoMove as never }]}>
          <MediaThumb m={m} toneOverride={cc.soft} style={StyleSheet.absoluteFill} iconSize={26} />
        </Animated.View>
      ) : (
        <MediaThumb m={m} toneOverride={cc.soft} style={StyleSheet.absoluteFill} iconSize={26} />
      )}
      {light ? null : (
        // A soft dark fade at the bottom for the title, and at the top too when there is a small label there.
        <LinearGradient
          colors={kicker ? ['rgba(17,24,36,0.5)', 'rgba(17,24,36,0)', 'rgba(17,24,36,0)', 'rgba(17,24,36,0.62)'] : ['rgba(17,24,36,0)', 'rgba(17,24,36,0)', 'rgba(17,24,36,0.62)']}
          locations={kicker ? [0, 0.32, 0.45, 1] : [0, 0.4, 1]}
          style={StyleSheet.absoluteFill}
          pointerEvents="none"
        />
      )}
      {kicker ? <Text style={[s.kicker, light && { color: '#F06455' }]}>{kicker}</Text> : null}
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
          // Quiet label: a small dot of the moment's color on a soft pill, instead of a solid colored block.
          <Frost dark={!light} style={s.pill}>
            <View style={[s.pillDot, { backgroundColor: labelColor ?? '#F06455' }]} />
            <Text style={[s.pillText, { color: light ? cc.onFill : '#FFFFFF' }]} numberOfLines={1}>{label}</Text>
          </Frost>
        ) : null}
        <Text style={[s.title, { fontSize: titleSize, lineHeight: Math.round(titleSize * 1.2) }, light && { color: cc.onFill }]} numberOfLines={2}>
          {m.title}
        </Text>
      </View>
      {/* A fine light edge, like a print's border catching the light */}
      <View pointerEvents="none" style={[s.edge, { borderRadius: r }]} />
    </PressableScale>
  );
  // The card fills an outer frame that takes the caller's size, so prints can peek out from behind it.
  const { borderRadius: _r, ...frame } = flat;
  return (
    <View style={frame}>
      {stacked ? (
        <>
          <View pointerEvents="none" style={[s.print, softShadow(mode), { borderRadius: r, transform: [{ rotate: '-3.5deg' }, { translateY: -3 }, { scale: 0.96 }] }]} />
          <View pointerEvents="none" style={[s.print, softShadow(mode), { borderRadius: r, transform: [{ rotate: '2.5deg' }, { translateY: -2 }, { scale: 0.98 }] }]} />
        </>
      ) : null}
      {zoom ? (
        <Link href={href} asChild>
          <Link.AppleZoom>{card}</Link.AppleZoom>
        </Link>
      ) : (
        card
      )}
    </View>
  );
}

/** A light, short shadow for photo cards, so nothing dark shows under the photo. */
function softShadow(mode: 'light' | 'dark') {
  return { boxShadow: mode === 'dark' ? '0 4px 14px -6px rgba(0,0,0,0.45)' : '0 4px 14px -6px rgba(41,54,77,0.14)' };
}

const useStyles = makeStyles(() => ({
  card: { borderRadius: radius.lg, overflow: 'hidden', backgroundColor: '#29364D' },
  fill: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 },
  print: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: '#FFFFFF', borderWidth: 4, borderColor: '#FFFFFF' },
  edge: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, borderRadius: radius.lg, borderWidth: StyleSheet.hairlineWidth, borderColor: 'rgba(255,255,255,0.28)' },
  kicker: { position: 'absolute', top: 14, left: 16, ...fonts.bodyBold, fontSize: 12, letterSpacing: 0.8, color: '#FFFFFF', textShadowColor: 'rgba(0,0,0,0.35)', textShadowRadius: 6, textShadowOffset: { width: 0, height: 1 } },
  badges: { position: 'absolute', top: 10, right: 10, flexDirection: 'row', gap: 5 },
  badge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 10, backgroundColor: 'rgba(0,0,0,0.45)' },
  badgeText: { ...fonts.bodyBold, fontSize: 10, color: '#FFFFFF' },
  caption: { position: 'absolute', left: 12, right: 12, bottom: 11, gap: 4, alignItems: 'flex-start' },
  pill: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 99, maxWidth: '100%' },
  pillDot: { width: 6, height: 6, borderRadius: 3 },
  pillText: { ...fonts.bodyBold, fontSize: 11, letterSpacing: 0.1 },
  title: { ...fonts.bodyBold, color: '#FFFFFF' },
}));
