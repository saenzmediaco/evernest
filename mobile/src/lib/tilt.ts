import { DeviceMotion } from 'expo-sensors';
import { useEffect } from 'react';
import { AccessibilityInfo, Animated, Easing } from 'react-native';

/**
 * How the phone is tilted, from -1 to 1 on each axis, measured from the way it is usually held.
 * One motion-sensor listener is shared by every card on screen, and it only runs while one is showing.
 */
export const tiltX = new Animated.Value(0);
export const tiltY = new Animated.Value(0);

const RANGE = 0.35; // radians (about 20 degrees) of tilt for the full effect
let users = 0;
let sub: { remove: () => void } | null = null;
let base: { b: number; g: number } | null = null;
let starting = false;

const clamp = (v: number) => Math.max(-1, Math.min(1, v));

function move(v: Animated.Value, to: number) {
  Animated.timing(v, { toValue: to, duration: 120, easing: Easing.out(Easing.quad), useNativeDriver: true }).start();
}

async function start() {
  if (sub || starting) return;
  starting = true;
  try {
    const reduce = await AccessibilityInfo.isReduceMotionEnabled().catch(() => false);
    const ok = await DeviceMotion.isAvailableAsync().catch(() => false);
    if (reduce || !ok || users === 0) return;
    DeviceMotion.setUpdateInterval(60);
    sub = DeviceMotion.addListener(({ rotation }) => {
      if (!rotation) return;
      const { beta, gamma } = rotation;
      // The resting angle slowly follows how the phone is held, so only changes in tilt move the cards.
      base = base ? { b: base.b * 0.97 + beta * 0.03, g: base.g * 0.97 + gamma * 0.03 } : { b: beta, g: gamma };
      move(tiltX, clamp((gamma - base.g) / RANGE));
      move(tiltY, clamp((beta - base.b) / RANGE));
    });
  } finally {
    starting = false;
  }
}

function stop() {
  sub?.remove();
  sub = null;
  base = null;
  move(tiltX, 0);
  move(tiltY, 0);
}

/** Keeps the motion sensor on while the calling component is on screen. */
export function useTilt(on = true) {
  useEffect(() => {
    if (!on) return;
    users += 1;
    start();
    return () => {
      users -= 1;
      if (users === 0) stop();
    };
  }, [on]);
}

/** A slight 3D turn for a card: it leans up to `deg` degrees toward the way the phone tips. */
export function tiltTransform(deg = 4) {
  return [
    { perspective: 900 },
    { rotateX: tiltY.interpolate({ inputRange: [-1, 1], outputRange: [`${deg}deg`, `-${deg}deg`] }) },
    { rotateY: tiltX.interpolate({ inputRange: [-1, 1], outputRange: [`-${deg}deg`, `${deg}deg`] }) },
  ];
}
