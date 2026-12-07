import { LinearGradient } from 'expo-linear-gradient';
import type { ReactNode } from 'react';
import { Pressable, Text, View } from 'react-native';
import { fonts } from '../theme';
import { useTheme } from '../lib/ThemeContext';

/**
 * A ring in the brand colors around the child's photo when there are new moments you haven't seen.
 * Tapping the ring opens them; without new moments the photo behaves as usual.
 */
export function NewRing({ size, active, onPress, label, children }: { size: number; active: boolean; onPress: () => void; label: string; children: ReactNode }) {
  const { colors } = useTheme();
  const outer = size + 12;
  return (
    <View style={{ width: outer, height: outer, alignItems: 'center', justifyContent: 'center' }}>
      {active ? (
        <LinearGradient
          colors={['#F06455', '#FFBE45', '#36A99A', '#536ACB']}
          start={{ x: 0, y: 1 }}
          end={{ x: 1, y: 0 }}
          style={{ position: 'absolute', width: outer, height: outer, borderRadius: outer / 2 }}
        />
      ) : null}
      {active ? <View style={{ position: 'absolute', width: size + 6, height: size + 6, borderRadius: (size + 6) / 2, backgroundColor: colors.cream }} /> : null}
      {children}
      {active ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={label}
          onPress={onPress}
          style={{ position: 'absolute', width: outer, height: outer, borderRadius: outer / 2 }}
        />
      ) : null}
    </View>
  );
}

/** Highlights: a saved circle with a cover photo and a name under it, like a small round album. */
export function HighlightCircle({ size = 66, children, label, onPress, accessibilityLabel }: { size?: number; children: ReactNode; label: string; onPress: () => void; accessibilityLabel?: string }) {
  const { colors } = useTheme();
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={accessibilityLabel ?? label} onPress={onPress} style={({ pressed }) => [{ width: size + 12, alignItems: 'center', gap: 6 }, pressed && { opacity: 0.8 }]}>
      <View style={{ width: size + 8, height: size + 8, borderRadius: (size + 8) / 2, borderWidth: 1.5, borderColor: colors.line, alignItems: 'center', justifyContent: 'center' }}>
        <View style={{ width: size, height: size, borderRadius: size / 2, overflow: 'hidden', backgroundColor: colors.paperWarm, alignItems: 'center', justifyContent: 'center' }}>{children}</View>
      </View>
      <Text numberOfLines={1} style={{ ...fonts.bodySemi, fontSize: 12, color: colors.ink, textAlign: 'center', maxWidth: '100%' }}>
        {label}
      </Text>
    </Pressable>
  );
}
