import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import type { ReactNode } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';
import type { Child } from '../lib/data';
import { useTheme } from '../lib/ThemeContext';
import { useChildPhoto } from './ChildAvatar';

/**
 * The child's profile photo as the full-width cover of Home. It melts into the page at the bottom,
 * where `children` (the age and name) sit over it. Tap and hold work like the round photo bubble.
 */
export function ChildCover({ child, height, children }: { child: Child; height: number; children: ReactNode }) {
  const { colors } = useTheme();
  const { press, busy, viewer } = useChildPhoto(child);
  return (
    <View style={{ height, justifyContent: 'flex-end' }}>
      <Pressable {...press} style={StyleSheet.absoluteFill}>
        <Image
          source={{ uri: child.avatar_url!, cacheKey: child.avatar_path ?? undefined }}
          style={StyleSheet.absoluteFill}
          contentFit="cover"
          transition={200}
          accessibilityIgnoresInvertColors
        />
        {/* A little shade at the top so the clock and battery stay readable */}
        <LinearGradient colors={['rgba(17,24,36,0.5)', 'rgba(17,24,36,0)']} style={{ position: 'absolute', top: 0, left: 0, right: 0, height: height * 0.28 }} />
        <LinearGradient
          colors={[`${colors.cream}00`, `${colors.cream}D9`, colors.cream]}
          locations={[0, 0.6, 1]}
          // One point past the edge, so no line of photo shows under the fade.
          style={{ position: 'absolute', left: 0, right: 0, bottom: -1, height: height * 0.46 }}
        />
        {busy ? (
          <View style={[StyleSheet.absoluteFill, { alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(0,0,0,0.35)' }]}>
            <ActivityIndicator color="#FFFFFF" />
          </View>
        ) : null}
      </Pressable>
      <View pointerEvents="none">{children}</View>
      {viewer}
    </View>
  );
}
