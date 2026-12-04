import { useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BottomBar } from '../components/BottomBar';
import { Body, DateField, ErrorText, Field, PrimaryButton, SecondaryButton, Title } from '../components/ui';
import { useApp } from '../lib/AppContext';
import { updateChild } from '../lib/data';
import { todayISO } from '../lib/dates';
import { colors, fonts } from '../theme';

/** The child's details, the account, and what's coming next. */
export default function Nest() {
  const insets = useSafeAreaInsets();
  const { child, setChild, session, signOut } = useApp();
  const [name, setName] = useState(child?.name ?? '');
  const [birth, setBirth] = useState(child?.birthdate ?? todayISO());
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);

  if (!child) return null;
  const changed = name.trim() !== child.name || birth !== child.birthdate;

  async function save() {
    if (!child) return;
    setBusy(true);
    setError('');
    setSaved(false);
    try {
      setChild(await updateChild(child.id, name.trim(), birth));
      setSaved(true);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not save.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <View style={{ flex: 1, backgroundColor: colors.cream }}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 20, paddingTop: insets.top + 20, paddingBottom: 32, gap: 14 }}>
          <Text style={s.small}>Your nest</Text>
          <Title style={{ marginTop: -10 }}>{child.name}’s nest</Title>

          <View style={s.card}>
            <Field label="Child's first name" value={name} onChangeText={(t) => { setName(t); setSaved(false); }} autoCapitalize="words" maxLength={80} />
            <DateField label="Birthday" value={birth} onChange={(d) => { setBirth(d); setSaved(false); }} maximumDate={new Date()} />
            <ErrorText>{error}</ErrorText>
            {saved ? <Body style={{ color: colors.sage }}>Saved.</Body> : null}
            <PrimaryButton label="Save details" onPress={save} disabled={!changed || !name.trim()} busy={busy} />
          </View>

          <View style={s.card}>
            <Text style={s.h2}>Coming next</Text>
            <Body muted>
              Inviting a co-parent and family, family notes and hearts, and the scrapbook view are on the way in the next version.
            </Body>
          </View>

          <View style={s.card}>
            <Text style={s.h2}>Account</Text>
            <Body muted>Signed in as {session?.user.email}</Body>
            <SecondaryButton
              label="Sign out"
              color={colors.muted}
              onPress={() =>
                Alert.alert('Sign out?', 'Your milestones stay saved. Sign back in any time to see them.', [
                  { text: 'Cancel', style: 'cancel' },
                  { text: 'Sign out', style: 'destructive', onPress: signOut },
                ])
              }
            />
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
      <BottomBar active="nest" />
    </View>
  );
}

const s = StyleSheet.create({
  small: { fontFamily: fonts.body, fontSize: 13, color: colors.muted },
  h2: { fontFamily: fonts.display, fontSize: 19, color: colors.ink },
  card: { padding: 16, borderRadius: 18, backgroundColor: '#fff', gap: 12 },
});
