import { LinearGradient } from 'expo-linear-gradient';
import type { ReactNode } from 'react';
import { Pressable, View } from 'react-native';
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
