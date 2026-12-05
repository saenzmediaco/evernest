import { GlassView, isGlassEffectAPIAvailable, isLiquidGlassAvailable } from 'expo-glass-effect';
import { useEffect, useState } from 'react';
import { AccessibilityInfo, Platform, View, type ColorValue, type StyleProp, type ViewProps, type ViewStyle } from 'react-native';
import { useTheme } from '../lib/ThemeContext';

/** True on iPhones with iOS 26+ where Apple's Liquid Glass can be drawn. Checked once. */
const GLASS_OK = (() => {
  if (Platform.OS !== 'ios') return false;
  try {
    // Some iOS 26 betas report glass but lack the API, which crashes: check both.
    return isLiquidGlassAvailable() && isGlassEffectAPIAvailable();
  } catch {
    return false;
  }
})();

/** Off when the person turned on Reduce Transparency, so glass becomes a solid surface. */
function useReduceTransparency() {
  const [reduce, setReduce] = useState(false);
  useEffect(() => {
    if (Platform.OS !== 'ios') return;
    let live = true;
    AccessibilityInfo.isReduceTransparencyEnabled().then((v) => live && setReduce(v));
    const sub = AccessibilityInfo.addEventListener('reduceTransparencyChanged', setReduce);
    return () => {
      live = false;
      sub.remove();
    };
  }, []);
  return reduce;
}

export function useGlassAvailable() {
  const reduce = useReduceTransparency();
  return GLASS_OK && !reduce;
}

type Props = ViewProps & {
  style?: StyleProp<ViewStyle>;
  /** Reacts to touch (Apple's bouncy glass). Use for buttons. */
  interactive?: boolean;
  tint?: ColorValue;
  /** Background used where glass isn't available (older iPhones, Android, Reduce Transparency). */
  fallback?: ColorValue;
};

/**
 * A floating Liquid Glass surface. On iOS 26+ it is Apple's real glass; elsewhere it is a
 * solid rounded card with a soft shadow, so the layout is the same everywhere.
 */
export function Glass({ style, interactive, tint, fallback, children, ...rest }: Props) {
  const { colors, mode } = useTheme();
  const glass = useGlassAvailable();
  if (glass) {
    return (
      <GlassView
        glassEffectStyle="regular"
        isInteractive={interactive}
        tintColor={tint}
        colorScheme={mode}
        style={style}
        {...rest}
      >
        {children}
      </GlassView>
    );
  }
  return (
    <View
      style={[
        {
          backgroundColor: fallback ?? colors.paper,
          shadowColor: '#000',
          shadowOpacity: mode === 'dark' ? 0.4 : 0.12,
          shadowRadius: 14,
          shadowOffset: { width: 0, height: 6 },
          elevation: 6,
        },
        style,
      ]}
      {...rest}
    >
      {children}
    </View>
  );
}
