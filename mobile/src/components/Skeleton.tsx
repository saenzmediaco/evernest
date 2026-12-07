import { LinearGradient } from 'expo-linear-gradient';
import { useEffect, useState } from 'react';
import { Animated, Easing, StyleSheet, View, type DimensionValue, type StyleProp, type ViewStyle } from 'react-native';
import { useTheme } from '../lib/ThemeContext';
import { radius } from '../theme';

/**
 * A soft placeholder shape that shimmers while the real thing loads,
 * so the screen keeps its layout instead of showing a spinning wheel.
 */
export function Skeleton({ width = '100%', height = 16, r = radius.sm, style }: { width?: DimensionValue; height?: DimensionValue; r?: number; style?: StyleProp<ViewStyle> }) {
  const { colors, mode } = useTheme();
  const [w, setW] = useState(0);
  const [x] = useState(() => new Animated.Value(0));
  useEffect(() => {
    const loop = Animated.loop(Animated.timing(x, { toValue: 1, duration: 1300, easing: Easing.inOut(Easing.quad), useNativeDriver: true }));
    loop.start();
    return () => loop.stop();
  }, [x]);
  const shine = mode === 'dark' ? 'rgba(255,255,255,0.07)' : 'rgba(255,255,255,0.75)';
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      onLayout={(e) => setW(e.nativeEvent.layout.width)}
      style={[{ width, height, borderRadius: r, overflow: 'hidden', backgroundColor: mode === 'dark' ? colors.paper : colors.paperWarm }, style]}
    >
      {w > 0 ? (
        <Animated.View style={[StyleSheet.absoluteFill, { width: w, transform: [{ translateX: x.interpolate({ inputRange: [0, 1], outputRange: [-w, w] }) }] }]}>
          <LinearGradient colors={['transparent', shine, 'transparent']} start={{ x: 0, y: 0.5 }} end={{ x: 1, y: 0.5 }} style={StyleSheet.absoluteFill} />
        </Animated.View>
      ) : null}
    </View>
  );
}

/** The Home moments grid while it loads: one big tile and four small ones. */
export function MomentGridSkeleton() {
  return (
    <View accessibilityLabel="Loading moments" style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10, justifyContent: 'space-between' }}>
      <Skeleton height={undefined} r={radius.lg} style={{ width: '100%', aspectRatio: 1.35 }} />
      {[0, 1, 2, 3].map((i) => (
        <Skeleton key={i} height={undefined} r={radius.md} style={{ width: '48.4%', aspectRatio: 0.9 }} />
      ))}
    </View>
  );
}

/** A list while it loads: rows with a square thumbnail and two lines of text. */
export function ListSkeleton({ rows = 5, thumb = 56 }: { rows?: number; thumb?: number }) {
  return (
    <View accessibilityLabel="Loading" style={{ gap: 14 }}>
      {Array.from({ length: rows }, (_, i) => (
        <View key={i} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <Skeleton width={thumb} height={thumb} r={radius.sm} />
          <View style={{ flex: 1, gap: 8 }}>
            <Skeleton width="70%" height={14} r={7} />
            <Skeleton width="45%" height={12} r={6} />
          </View>
        </View>
      ))}
    </View>
  );
}
