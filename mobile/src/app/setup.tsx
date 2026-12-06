import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Body, DateField, ErrorText, Field, PrimaryButton, SecondaryButton, Title } from '../components/ui';
import { useApp } from '../lib/AppContext';
import { markWelcomePending, usePlan } from '../lib/PlanContext';
import { createChild, joinWithCode, setMyName } from '../lib/data';
import { todayISO } from '../lib/dates';
import { fonts } from '../theme';
import { makeStyles, useTheme } from '../lib/ThemeContext';
import { NestSymbol } from '../components/Logo';

type Mode = 'start' | 'join';

/** Start a nest for your child, or join someone's nest with an invite code. */
export default function Setup() {
  const s = useStyles();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const { child, userId, myName, setMyNameLocal, reloadChildren, signOut } = useApp();
  const plan = usePlan();
  const [firstTime] = useState(!child);

  // After the first nest is ready, go straight to its timeline.
  useEffect(() => {
    if (firstTime && child) router.replace('/');
  }, [firstTime, child]);
  const [mode, setMode] = useState<Mode>('start');
  const [yourName, setYourName] = useState(myName ?? '');
  const [name, setName] = useState('');
  const [birth, setBirth] = useState(todayISO());
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const needsName = !myName;
  const ready = (!needsName || yourName.trim().length > 0) && (mode === 'start' ? name.trim().length > 0 : code.trim().length >= 6);

  async function go() {
    if (!userId) return;
    // A second child needs EverNest Plus (after launch, or while previewing the free plan).
    if (mode === 'start' && !plan.allow('child')) return;
    setBusy(true);
    setError('');
    try {
      if (needsName) {
        await setMyName(userId, yourName.trim());
        setMyNameLocal(yourName.trim());
      }
      const id = mode === 'start' ? (await createChild(name.trim(), birth)).id : await joinWithCode(code);
      if (firstTime && mode === 'start' && plan.active) await markWelcomePending();
      await reloadChildren(id);
      plan.refresh();
      if (!firstTime) router.back();
    } catch (e) {
      setBusy(false);
      // Someone joining with a code never sees a sales screen, only the reason.
      if (mode === 'start' && plan.handleError(e)) return;
      setError(e instanceof Error ? e.message : 'Something went wrong. Please try again.');
    }
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: colors.cream }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ flexGrow: 1, padding: 24, paddingTop: firstTime ? insets.top + 40 : 24, paddingBottom: insets.bottom + 24, gap: 16 }}
      >
        {firstTime && <NestSymbol size={84} crop />}
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <Title style={{ flex: 1 }}>{firstTime ? 'Welcome to EverNest' : 'Add a nest'}</Title>
          {!firstTime && (
            <Pressable accessibilityRole="button" onPress={() => router.back()} style={{ padding: 12 }}>
              <Text style={s.cancel}>Cancel</Text>
            </Pressable>
          )}
        </View>

        <View style={s.switcher}>
          {(['start', 'join'] as Mode[]).map((m) => (
            <Pressable
              key={m}
              accessibilityRole="tab"
              accessibilityState={{ selected: mode === m }}
              onPress={() => {
                setMode(m);
                setError('');
              }}
              style={[s.switchItem, mode === m && s.switchOn]}
            >
              <Text style={[s.switchText, mode === m && { color: colors.ink }]}>{m === 'start' ? 'Add my child' : 'I have an invite code'}</Text>
            </Pressable>
          ))}
        </View>

        {needsName && (
          <Field label="Your name, as family will see it" value={yourName} onChangeText={setYourName} placeholder="e.g. Gigi, Mom, Grandma Rosa" autoCapitalize="words" maxLength={60} />
        )}

        {mode === 'start' ? (
          <>
            <Body muted>Start a nest for your little one. You can invite a co-parent and family next.</Body>
            <Field label="Child's first name" value={name} onChangeText={setName} placeholder="e.g. Mila" autoCapitalize="words" maxLength={80} />
            <DateField label="Birthday" value={birth} onChange={setBirth} maximumDate={new Date()} />
          </>
        ) : (
          <>
            <Body muted>Someone invited you? Type the 6-letter code from their message.</Body>
            <Field
              label="Invite code"
              value={code}
              onChangeText={(t) => setCode(t.toUpperCase())}
              placeholder="e.g. KD8AC9"
              autoCapitalize="characters"
              autoCorrect={false}
              maxLength={8}
              style={{ ...fonts.bodyBold, fontSize: 20, letterSpacing: 4 }}
            />
          </>
        )}

        <ErrorText>{error}</ErrorText>
        <PrimaryButton label={mode === 'start' ? 'Start the timeline' : 'Join the nest'} onPress={go} disabled={!ready} busy={busy} />
        {firstTime && <SecondaryButton label="Use a different account" onPress={signOut} color={colors.muted} />}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const useStyles = makeStyles((colors) => ({
  cancel: { ...fonts.bodySemi, fontSize: 15, color: colors.muted },
  switcher: { flexDirection: 'row', backgroundColor: colors.paperWarm, borderRadius: 24, padding: 4 },
  switchItem: { flex: 1, minHeight: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 6 },
  switchOn: { backgroundColor: colors.paper },
  switchText: { ...fonts.bodyBold, fontSize: 14, color: colors.muted, textAlign: 'center' },
}));
