import { useEffect, useRef, useState, type ComponentProps } from 'react';
import { AccessibilityInfo, Animated, Easing, Pressable, StyleSheet, Text } from 'react-native';



/**
 * A Pressable with a quiet press: it dims slightly while held, with no movement.
 * Works as a drop-in for Pressable (style may be a function of `pressed`).
 */
export function PressableScale({ scaleTo: _scaleTo, style, ...rest }: ComponentProps<typeof Pressable> & { scaleTo?: number }) {
  return (
    <Pressable
      {...rest}
      style={(state) => {
        const resolved = StyleSheet.flatten(typeof style === 'function' ? style(state) : style) ?? {};
        return state.pressed ? { ...resolved, opacity: (resolved.opacity ?? 1) * 0.88 } : resolved;
      }}
    />
  );
}

/** A number that counts up from zero the first time it shows. Skipped when the phone asks for reduced motion. */
export function CountUp({ value, duration = 700, ...text }: { value: number; duration?: number } & ComponentProps<typeof Text>) {
  const [shown, setShown] = useState(value);
  const done = useRef(false);
  useEffect(() => {
    if (done.current || !Number.isFinite(value) || value <= 0) {
      setShown(value);
      return;
    }
    done.current = true;
    let stop = false;
    const v = new Animated.Value(0);
    const id = v.addListener(({ value: x }) => !stop && setShown(Math.round(x)));
    AccessibilityInfo.isReduceMotionEnabled()
      .then((reduce) => {
        if (reduce) return setShown(value);
        setShown(0);
        Animated.timing(v, { toValue: value, duration, easing: Easing.out(Easing.cubic), useNativeDriver: false }).start();
      })
      .catch(() => setShown(value));
    return () => {
      stop = true;
      v.removeListener(id);
    };
  }, [value, duration]);
  return <Text {...text}>{shown}</Text>;
}

/** Gently fades and lifts its children in when they first appear. */
export function FadeIn({ children, delay = 0, style }: { children: React.ReactNode; delay?: number; style?: ComponentProps<typeof Animated.View>['style'] }) {
  const [a] = useState(() => new Animated.Value(0));
  useEffect(() => {
    Animated.timing(a, { toValue: 1, duration: 360, delay, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start();
  }, [a, delay]);
  return (
    <Animated.View style={[style, { opacity: a, transform: [{ translateY: a.interpolate({ inputRange: [0, 1], outputRange: [8, 0] }) }] }]}>{children}</Animated.View>
  );
}

/**
 * A screen's content settles into place when it opens: it fades in while growing from just under
 * full size, so switching tabs feels layered instead of a flat swap. Off with Reduce Motion.
 */
export function ScreenIn({ children, style }: { children: React.ReactNode; style?: ComponentProps<typeof Animated.View>['style'] }) {
  const [a] = useState(() => new Animated.Value(0));
  useEffect(() => {
    let live = true;
    AccessibilityInfo.isReduceMotionEnabled()
      .catch(() => false)
      .then((reduce) => {
        if (!live) return;
        if (reduce) return a.setValue(1);
        Animated.spring(a, { toValue: 1, useNativeDriver: true, speed: 14, bounciness: 3 }).start();
      });
    return () => {
      live = false;
    };
  }, [a]);
  return (
    <Animated.View
      style={[
        { flex: 1, opacity: a.interpolate({ inputRange: [0, 1], outputRange: [0.4, 1], extrapolate: 'clamp' }), transform: [{ scale: a.interpolate({ inputRange: [0, 1], outputRange: [0.975, 1] }) }, { translateY: a.interpolate({ inputRange: [0, 1], outputRange: [10, 0] }) }] },
        style,
      ]}
    >
      {children}
    </Animated.View>
  );
}
