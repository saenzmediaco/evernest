import { useEffect, useRef, useState, type ComponentProps } from 'react';
import { AccessibilityInfo, Animated, Easing, Pressable, StyleSheet, Text, type GestureResponderEvent, type TransformsStyle } from 'react-native';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

type ScaleProps = ComponentProps<typeof Pressable> & {
  scaleTo?: number;
  /** Extra animated transforms applied before the press scale, such as a tilt. */
  transformBefore?: Animated.WithAnimatedValue<TransformsStyle['transform']>;
};

/**
 * A Pressable that gives a soft spring when pressed: it sinks a little into the page and bounces back.
 * Works as a drop-in for Pressable (style may be a function of `pressed`).
 */
export function PressableScale({ scaleTo = 0.97, transformBefore, onPressIn, onPressOut, style, ...rest }: ScaleProps) {
  const [scale] = useState(() => new Animated.Value(1));
  const [pressed, setPressed] = useState(false);
  const spring = (to: number) => Animated.spring(scale, { toValue: to, useNativeDriver: true, speed: 40, bounciness: to === 1 ? 8 : 0 }).start();
  // Animated components can't take a style function, so work out the style here and hand over a plain one.
  const resolved = StyleSheet.flatten(typeof style === 'function' ? style({ pressed }) : style) ?? {};
  return (
    <AnimatedPressable
      {...rest}
      onPressIn={(e: GestureResponderEvent) => {
        setPressed(true);
        spring(scaleTo);
        onPressIn?.(e);
      }}
      onPressOut={(e: GestureResponderEvent) => {
        setPressed(false);
        spring(1);
        onPressOut?.(e);
      }}
      style={[
        resolved,
        {
          // While pressed it also drops 1.5pt, as if pushed into the page.
          transform: [
            ...((transformBefore as object[] | undefined) ?? []),
            { translateY: scale.interpolate({ inputRange: [scaleTo, 1], outputRange: [1.5, 0], extrapolate: 'clamp' }) },
            { scale },
          ] as never,
        },
      ]}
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
