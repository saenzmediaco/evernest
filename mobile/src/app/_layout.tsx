import { Manrope_500Medium, Manrope_600SemiBold } from '@expo-google-fonts/manrope';
import { Outfit_500Medium, Outfit_600SemiBold } from '@expo-google-fonts/outfit';
import { useFonts } from 'expo-font';
import * as Linking from 'expo-linking';
import { router, SplashScreen, Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useRef, useState } from 'react';
import { ScrollView, Text } from 'react-native';
import { Dialog } from '../lib/dialog';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { DialogHost } from '../components/DialogHost';
import { PrimaryButton } from '../components/ui';
import { AppProvider, useApp } from '../lib/AppContext';
import { handleAuthLink } from '../lib/authLinks';
import { PlanProvider } from '../lib/PlanContext';
import { isConfigured } from '../lib/supabase';
import { LoadingScreen } from '../components/LoadingScreen';
import { setOptions as setSplashOptions } from 'expo-splash-screen';
import { fonts } from '../theme';
import { ThemeProvider, useTheme } from '../lib/ThemeContext';

SplashScreen.preventAutoHideAsync().catch(() => {});
// The logo screen fades away gently instead of snapping off.
setSplashOptions({ fade: true, duration: 400 });

export default function RootLayout() {
  const [loaded, fontError] = useFonts({
    Outfit_600SemiBold,
    Outfit_500Medium,
    Manrope_500Medium,
    Manrope_600SemiBold,
  });
  // If the fonts can't load, carry on with the phone's own fonts rather than a blank screen.
  const fontsLoaded = loaded || !!fontError;
  return (
    <SafeAreaProvider>
      {!isConfigured ? (
        <ThemeProvider schemeId={null}>
          <ThemedStatusBar />
          <NotConfigured ready={fontsLoaded} />
        </ThemeProvider>
      ) : (
        <AppProvider>
          <PlanProvider>
            <ChildTheme>
              <ThemedStatusBar />
              <Routes fontsLoaded={fontsLoaded} />
              <DialogHost />
            </ChildTheme>
          </PlanProvider>
        </AppProvider>
      )}
    </SafeAreaProvider>
  );
}

/** Each child's nest has its own color scheme. */
function ChildTheme({ children }: { children: React.ReactNode }) {
  const { child } = useApp();
  return <ThemeProvider schemeId={child?.theme}>{children}</ThemeProvider>;
}

function ThemedStatusBar() {
  const { mode } = useTheme();
  return <StatusBar style={mode === 'dark' ? 'light' : 'dark'} />;
}

function Routes({ fontsLoaded }: { fontsLoaded: boolean }) {
  const { colors } = useTheme();
  const { loading, session, child, loadError, reloadChildren } = useApp();
  const ready = fontsLoaded && !loading;
  const recovery = useRef(false);
  const [linkSeen, setLinkSeen] = useState(0);
  const [linkError, setLinkError] = useState('');

  // Password-reset links from email open the app with sign-in tokens attached.
  useEffect(() => {
    const handle = (url: string | null) =>
      handleAuthLink(url)
        .then((type) => {
          if (type === 'recovery') {
            recovery.current = true;
            setLinkSeen((n) => n + 1);
          }
        })
        .catch((e) => setLinkError(e instanceof Error ? e.message : 'That link didn’t work.'));
    Linking.getInitialURL().then(handle);
    const sub = Linking.addEventListener('url', ({ url }) => handle(url));
    return () => sub.remove();
  }, []);

  useEffect(() => {
    if (recovery.current && session && ready) {
      recovery.current = false;
      router.push('/reset-password');
    }
  }, [linkSeen, session, ready]);

  useEffect(() => {
    if (linkError) Dialog.alert('That link didn’t work', `${linkError}\n\nAsk for a new reset email from the sign-in screen.`, [{ text: 'OK', onPress: () => setLinkError('') }]);
  }, [linkError]);

  useEffect(() => {
    if (ready) SplashScreen.hideAsync().catch(() => {});
  }, [ready]);

  // Same picture as the phone's launch screen, in case it shows for a moment longer.
  if (!ready) return <LoadingScreen />;

  if (loadError) {
    return (
      <ScrollView contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', padding: 24, gap: 14, backgroundColor: colors.cream }}>
        <Text style={{ ...fonts.display, fontSize: 24, color: colors.ink }}>Couldn’t reach EverNest</Text>
        <Text style={{ ...fonts.body, fontSize: 15, color: colors.muted, lineHeight: 21 }}>
          Check your internet connection and try again. If this keeps happening, the database setup step may not have been run yet.
        </Text>
        <Text style={{ ...fonts.body, fontSize: 13, color: colors.muted }}>{loadError}</Text>
        <PrimaryButton label="Try again" onPress={() => reloadChildren()} />
      </ScrollView>
    );
  }

  const signedIn = !!session;
  return (
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.cream }, fullScreenGestureEnabled: true }}>
      <Stack.Protected guard={!signedIn}>
        <Stack.Screen name="sign-in" />
      </Stack.Protected>
      <Stack.Protected guard={signedIn && !!child}>
        <Stack.Screen name="index" options={{ animation: 'fade', animationDuration: 220 }} />
        <Stack.Screen name="scrapbook" options={{ animation: 'fade', animationDuration: 220 }} />
        <Stack.Screen name="family" options={{ animation: 'fade', animationDuration: 220 }} />
        <Stack.Screen name="add" options={{ presentation: 'modal' }} />
        <Stack.Screen name="milestone/[id]" />
        <Stack.Screen name="viewer" options={{ presentation: 'fullScreenModal', animation: 'fade' }} />
        <Stack.Screen name="activity" />
        <Stack.Screen name="search" />
        <Stack.Screen name="ask" />
        <Stack.Screen name="recaps" />
        <Stack.Screen name="activities" />
        <Stack.Screen name="about" />
        <Stack.Screen name="recap/[month]" />
        <Stack.Screen name="settings" />
        <Stack.Screen name="letters" />
        <Stack.Screen name="letter/[id]" />
        <Stack.Screen name="songs" />
        <Stack.Screen name="song/[id]" />
        <Stack.Screen name="albums" />
        <Stack.Screen name="album/[id]" />
      </Stack.Protected>
      {/* Start a nest or join one with a code: the first screen with no nest yet, and reachable later from Family. */}
      <Stack.Protected guard={signedIn}>
        <Stack.Screen name="setup" options={{ presentation: child ? 'modal' : undefined }} />
        <Stack.Screen name="reset-password" />
        <Stack.Screen name="plus" options={{ presentation: 'modal' }} />
      </Stack.Protected>
    </Stack>
  );
}

/** Shown when the .env file with the Supabase address and key is missing. */
function NotConfigured({ ready }: { ready: boolean }) {
  const { colors } = useTheme();
  useEffect(() => {
    if (ready) SplashScreen.hideAsync().catch(() => {});
  }, [ready]);
  if (!ready) return null;
  return (
    <ScrollView contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', padding: 24, gap: 12, backgroundColor: colors.cream }}>
      <Text style={{ ...fonts.display, fontSize: 26, color: colors.ink }}>Almost there</Text>
      <Text style={{ ...fonts.body, fontSize: 15, color: colors.muted, lineHeight: 22 }}>
        EverNest doesn’t know which Supabase project to use yet. Create the file mobile/.env from .env.example, paste in your Supabase Project URL and anon public key, then restart with npx expo start.
      </Text>
    </ScrollView>
  );
}
