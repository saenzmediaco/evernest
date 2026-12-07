import { router } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Body, ErrorText, Field, PrimaryButton, Title } from '../components/ui';
import { useApp } from '../lib/AppContext';
import { supabase } from '../lib/supabase';
import { useTheme } from '../lib/ThemeContext';

/** Opened from the password-reset email: choose a new password. */
export default function ResetPassword() {
  const { colors } = useTheme();
  const { session } = useApp();
  const email = session?.user.email ?? '';
  const insets = useSafeAreaInsets();
  const [password, setPassword] = useState('');
  const [again, setAgain] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const valid = password.length >= 8 && password === again;

  async function save() {
    setBusy(true);
    setError('');
    const { error: e } = await supabase.auth.updateUser({ password });
    setBusy(false);
    if (e) setError(e.message);
    else router.replace('/');
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: colors.cream }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 24, paddingTop: insets.top + 48, gap: 14 }}>
        <Title>Choose a new password</Title>
        {email ? <Body muted>Signed in as {email}. If that isn’t you, close this screen and sign out.</Body> : null}
        <Body muted>At least 8 characters. You’ll stay signed in on this phone.</Body>
        <Field label="New password" value={password} onChangeText={setPassword} secureTextEntry autoComplete="new-password" textContentType="newPassword" />
        <Field label="Type it again" value={again} onChangeText={setAgain} secureTextEntry autoComplete="new-password" textContentType="newPassword" onSubmitEditing={valid ? save : undefined} />
        {again.length > 0 && again !== password ? <ErrorText>The two passwords don’t match yet.</ErrorText> : <ErrorText>{error}</ErrorText>}
        <PrimaryButton label="Save password" onPress={save} disabled={!valid} busy={busy} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
