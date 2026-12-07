import { useEffect, useState } from 'react';
import { Animated, Easing, View } from 'react-native';
import { useTheme } from '../lib/ThemeContext';
import { NestSymbol } from './Logo';

/** The EverNest logo on the page color, breathing softly, while the app gets ready. */
export function LoadingScreen() {
  const { colors } = useTheme();
  const [a] = useState(() => new Animated.Value(0));
  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(a, { toValue: 1, duration: 900, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
        Animated.timing(a, { toValue: 0, duration: 900, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [a]);
  return (
    <View accessibilityLabel="Loading EverNest" style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.cream }}>
      <Animated.View style={{ opacity: a.interpolate({ inputRange: [0, 1], outputRange: [0.75, 1] }), transform: [{ scale: a.interpolate({ inputRange: [0, 1], outputRange: [0.97, 1.03] }) }] }}>
        <NestSymbol size={120} crop />
      </Animated.View>
    </View>
  );
}
