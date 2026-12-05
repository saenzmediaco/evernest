import { Fredoka_500Medium, Fredoka_600SemiBold, Fredoka_700Bold } from '@expo-google-fonts/fredoka';
import { Quicksand_500Medium, Quicksand_600SemiBold, Quicksand_700Bold } from '@expo-google-fonts/quicksand';
import { useFonts } from 'expo-font';
import { SplashScreen, Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { ScrollView, Text } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { PrimaryButton } from '../components/ui';
import { AppProvider, useApp } from '../lib/AppContext';
import { isConfigured } from '../lib/supabase';
import { fonts } from '../theme';
import { ThemeProvider, useTheme } from '../lib/ThemeContext';

SplashScreen.preventAutoHideAsync().catch(() => {});

export default function RootLayout() {
  const [loaded, fontError] = useFonts({
    Fredoka_500Medium,
    Fredoka_600SemiBold,
    Fredoka_700Bold,
    Quicksand_500Medium,
    Quicksand_600SemiBold,
    Quicksand_700Bold,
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
          <ChildTheme>
            <ThemedStatusBar />
            <Routes fontsLoaded={fontsLoaded} />
          </ChildTheme>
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

  useEffect(() => {
    if (ready) SplashScreen.hideAsync().catch(() => {});
  }, [ready]);

  if (!ready) return null;

  if (loadError) {
    return (
      <ScrollView contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', padding: 24, gap: 14, backgroundColor: colors.cream }}>
        <Text style={{ fontFamily: fonts.display, fontSize: 24, color: colors.ink }}>Couldn’t reach EverNest</Text>
        <Text style={{ fontFamily: fonts.body, fontSize: 15, color: colors.muted, lineHeight: 21 }}>
          Check your internet connection and try again. If this keeps happening, the database setup step may not have been run yet.
        </Text>
        <Text style={{ fontFamily: fonts.body, fontSize: 13, color: colors.muted }}>{loadError}</Text>
        <PrimaryButton label="Try again" onPress={() => reloadChildren()} />
      </ScrollView>
    );
  }

  const signedIn = !!session;
  return (
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.cream } }}>
      <Stack.Protected guard={!signedIn}>
        <Stack.Screen name="sign-in" />
      </Stack.Protected>
      <Stack.Protected guard={signedIn && !!child}>
        <Stack.Screen name="index" />
        <Stack.Screen name="scrapbook" options={{ animation: 'none' }} />
        <Stack.Screen name="family" options={{ animation: 'none' }} />
        <Stack.Screen name="add" options={{ presentation: 'modal' }} />
        <Stack.Screen name="milestone/[id]" />
        <Stack.Screen name="search" />
        <Stack.Screen name="ask" />
        <Stack.Screen name="recaps" />
        <Stack.Screen name="recap/[month]" />
        <Stack.Screen name="settings" />
        <Stack.Screen name="letters" />
        <Stack.Screen name="letter/[id]" />
        <Stack.Screen name="albums" />
        <Stack.Screen name="album/[id]" />
      </Stack.Protected>
      {/* Start a nest or join one with a code: the first screen with no nest yet, and reachable later from Family. */}
      <Stack.Protected guard={signedIn}>
        <Stack.Screen name="setup" options={{ presentation: child ? 'modal' : undefined }} />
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
      <Text style={{ fontFamily: fonts.display, fontSize: 26, color: colors.ink }}>Almost there</Text>
      <Text style={{ fontFamily: fonts.body, fontSize: 15, color: colors.muted, lineHeight: 22 }}>
        EverNest doesn’t know which Supabase project to use yet. Create the file mobile/.env from .env.example, paste in your Supabase Project URL and anon public key, then restart with npx expo start.
      </Text>
    </ScrollView>
  );
}
