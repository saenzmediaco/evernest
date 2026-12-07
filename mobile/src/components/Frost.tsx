import { BlurView } from 'expo-blur';
import { View, type StyleProp, type ViewStyle } from 'react-native';
import { useFrostAvailable } from './Glass';

/**
 * A small frosted-glass surface (for labels over photos): blurs the photo behind it.
 * Falls back to a see-through dark or light fill where blur isn't available.
 */
export function Frost({ dark = true, style, children }: { dark?: boolean; style?: StyleProp<ViewStyle>; children?: React.ReactNode }) {
  const ok = useFrostAvailable();
  if (!ok) {
    return <View style={[{ backgroundColor: dark ? 'rgba(23,32,49,0.42)' : 'rgba(255,255,255,0.75)' }, style]}>{children}</View>;
  }
  return (
    <BlurView intensity={dark ? 30 : 50} tint={dark ? 'dark' : 'light'} style={[{ overflow: 'hidden', backgroundColor: dark ? 'rgba(23,32,49,0.16)' : 'rgba(255,255,255,0.35)' }, style]}>
      {children}
    </BlurView>
  );
}
