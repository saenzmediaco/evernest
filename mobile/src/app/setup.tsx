import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Body, DateField, ErrorText, Field, PrimaryButton, SecondaryButton, Title } from '../components/ui';
import { useApp } from '../lib/AppContext';
import { createChild } from '../lib/data';
import { todayISO } from '../lib/dates';
import { colors } from '../theme';

/** First run: who is this nest for? */
export default function Setup() {
  const insets = useSafeAreaInsets();
  const { setChild, signOut } = useApp();
  const [name, setName] = useState('');
  const [birth, setBirth] = useState(todayISO());
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function save() {
    setBusy(true);
    setError('');
    try {
      setChild(await createChild(name.trim(), birth));
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not save. Please try again.');
      setBusy(false);
    }
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ flexGrow: 1, padding: 24, paddingTop: insets.top + 40, paddingBottom: insets.bottom + 24, gap: 16, backgroundColor: colors.cream }}
      >
        <Title>Who is this nest for?</Title>
        <Body muted>Add your little one. You can change this later.</Body>
        <Field label="Child's first name" value={name} onChangeText={setName} placeholder="e.g. Mila" autoCapitalize="words" maxLength={80} />
        <DateField label="Birthday" value={birth} onChange={setBirth} maximumDate={new Date()} />
        <ErrorText>{error}</ErrorText>
        <PrimaryButton label="Start the timeline" onPress={save} disabled={!name.trim()} busy={busy} />
        <SecondaryButton label="Use a different account" onPress={signOut} color={colors.muted} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
