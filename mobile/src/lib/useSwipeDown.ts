import { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, PanResponder } from 'react-native';

/**
 * Pull a full-screen picture down to close it, the same way everywhere in the app.
 * The picture follows your finger, shrinks and fades a little, and closes past a short distance.
 * Spread `panHandlers` on the full-screen view and add `style` to it.
 * `canSwipe` lets a zoomed-in photo pan freely instead (return false while zoomed).
 */
export function useSwipeDown(onClose: () => void, canSwipe?: () => boolean) {
  // The latest callbacks, kept in one object the gesture reads when it runs.
  const latest = useRef({ close: onClose, can: canSwipe });
  useEffect(() => {
    latest.current = { close: onClose, can: canSwipe };
  });
  const [drag] = useState(() => new Animated.Value(0));
  const pan = useMemo(() => {
    const wants = (dx: number, dy: number, touches: number) =>
      touches === 1 && dy > 12 && Math.abs(dy) > Math.abs(dx) * 1.6 && (latest.current.can ? latest.current.can() : true);
    // The handlers only read `latest` while a finger moves, never during render.
    // eslint-disable-next-line react-hooks/refs
    return PanResponder.create({
      // Capture, so a photo inside a zoomable scroll view still closes when it isn't zoomed in.
      onMoveShouldSetPanResponderCapture: (_e, g) => wants(g.dx, g.dy, g.numberActiveTouches),
      onMoveShouldSetPanResponder: (_e, g) => wants(g.dx, g.dy, g.numberActiveTouches),
      onPanResponderMove: (_e, g) => drag.setValue(Math.max(0, g.dy)),
      onPanResponderRelease: (_e, g) => {
        if (g.dy > 120 || g.vy > 1.2) {
          Animated.timing(drag, { toValue: 900, duration: 180, useNativeDriver: true }).start(() => {
            latest.current.close();
            // Ready for the next time it opens.
            setTimeout(() => drag.setValue(0), 400);
          });
        } else {
          Animated.spring(drag, { toValue: 0, useNativeDriver: true, bounciness: 6 }).start();
        }
      },
      onPanResponderTerminationRequest: () => false,
      onPanResponderTerminate: () => Animated.spring(drag, { toValue: 0, useNativeDriver: true }).start(),
    });
  }, [drag]);
  const style = {
    opacity: drag.interpolate({ inputRange: [0, 400], outputRange: [1, 0.4], extrapolate: 'clamp' }),
    transform: [{ translateY: drag }, { scale: drag.interpolate({ inputRange: [0, 400], outputRange: [1, 0.9], extrapolate: 'clamp' }) }],
  };
  return { panHandlers: pan.panHandlers, style };
}
