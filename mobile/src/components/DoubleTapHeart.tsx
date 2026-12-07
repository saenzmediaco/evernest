import { useRef, useState, type ReactNode } from 'react';
import { Animated, Easing, Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { HeartIcon } from './Icons';
import { tap } from '../lib/haptics';

/**
 * Double-tap anywhere on the photo to give it a heart: a coral heart pops up in the middle and fades.
 * `onSingleTap` runs after a short wait when there was no second tap.
 */
export function DoubleTapHeart({
  children,
  onHeart,
  onSingleTap,
  style,
  accessibilityLabel,
}: {
  children: ReactNode;
  /** Called on a double tap. Give the heart here (a double tap never takes a heart away). */
  onHeart: () => void;
  onSingleTap?: () => void;
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
}) {
  const last = useRef(0);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [pop] = useState(() => new Animated.Value(0));

  function burst() {
    pop.setValue(0);
    Animated.sequence([
      Animated.spring(pop, { toValue: 1, useNativeDriver: true, speed: 18, bounciness: 12 }),
      Animated.delay(300),
      Animated.timing(pop, { toValue: 2, duration: 220, easing: Easing.in(Easing.quad), useNativeDriver: true }),
    ]).start();
  }

  function onPress() {
    const now = Date.now();
    if (now - last.current < 280) {
      last.current = 0;
      if (timer.current) clearTimeout(timer.current);
      tap();
      burst();
      onHeart();
      return;
    }
    last.current = now;
    if (onSingleTap) {
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(() => {
        if (last.current === now) onSingleTap();
      }, 290);
    }
  }

  return (
    <Pressable
      onPress={onPress}
      accessibilityLabel={accessibilityLabel}
      accessibilityHint="Double-tap to give it a heart"
      accessibilityActions={[{ name: 'magicTap', label: 'Give a heart' }]}
      onAccessibilityAction={() => {
        burst();
        onHeart();
      }}
      style={style}
    >
      {children}
      <View pointerEvents="none" style={[StyleSheet.absoluteFill, { alignItems: 'center', justifyContent: 'center' }]}>
        <Animated.View
          style={{
            opacity: pop.interpolate({ inputRange: [0, 0.2, 1, 2], outputRange: [0, 1, 1, 0] }),
            transform: [{ scale: pop.interpolate({ inputRange: [0, 1, 2], outputRange: [0.3, 1, 1.25] }) }],
          }}
        >
          <HeartIcon size={96} filled color="#F06455" />
        </Animated.View>
      </View>
    </Pressable>
  );
}
