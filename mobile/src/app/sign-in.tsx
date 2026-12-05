import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Body, ErrorText, Field, PrimaryButton } from '../components/ui';
import { supabase } from '../lib/supabase';
import { fonts } from '../theme';
import { makeStyles, useTheme } from '../lib/ThemeContext';
import { Logo } from '../components/Logo';
import { resetRedirectUrl } from '../lib/authLinks';
import { PrivacySheet } from '../components/PrivacyView';

type Mode = 'signIn' | 'signUp';

export default function SignIn() {
  const s = useStyles();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const [mode, setMode] = useState<Mode>('signIn');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [showPrivacy, setShowPrivacy] = useState(false);

  const valid = /\S+@\S+\.\S+/.test(email.trim()) && password.length >= 8;

  async function submit() {
    setError('');
    setNotice('');
    setBusy(true);
    try {
      if (mode === 'signIn') {
        const { error: e } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
        if (e) setError(e.message === 'Invalid login credentials' ? 'That email and password don\'t match an account.' : e.message);
      } else {
        const { data, error: e } = await supabase.auth.signUp({ email: email.trim(), password });
        if (e) setError(e.message);
        else if (!data.session) {
          setNotice('Check your email and tap the confirmation link, then come back here and sign in.');
          setMode('signIn');
        }
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Something went wrong. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  async function forgot() {
    setError('');
    if (!/\S+@\S+\.\S+/.test(email.trim())) {
      setError('Type your email above first, then tap "Forgot password" again.');
      return;
    }
    const { error: e } = await supabase.auth.resetPasswordForEmail(email.trim(), { redirectTo: resetRedirectUrl() });
    if (e) setError(e.message);
    else setNotice('If that email has an account, a reset link is on its way. Open it on this phone.');
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[s.wrap, { paddingTop: insets.top + 48, paddingBottom: insets.bottom + 24 }]}
      >
        <Logo layout="stacked" size={96} color={colors.ink} style={{ marginBottom: 18 }} />
        <Body muted style={{ textAlign: 'center', marginBottom: 12 }}>
          Every first, in one place. Photos, videos and the story behind them.
        </Body>

        <View style={s.switcher}>
          {(['signIn', 'signUp'] as Mode[]).map((m) => (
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
              <Text style={[s.switchText, mode === m && { color: colors.ink }]}>{m === 'signIn' ? 'Sign in' : 'Create account'}</Text>
            </Pressable>
          ))}
        </View>

        <View style={{ gap: 14, alignSelf: 'stretch' }}>
          <Field label="Email" value={email} onChangeText={setEmail} autoCapitalize="none" autoComplete="email" keyboardType="email-address" textContentType="emailAddress" placeholder="you@example.com" />
          <Field
            label={mode === 'signUp' ? 'Password (at least 8 characters)' : 'Password'}
            value={password}
            onChangeText={setPassword}
            secureTextEntry
            autoComplete={mode === 'signUp' ? 'new-password' : 'current-password'}
            textContentType={mode === 'signUp' ? 'newPassword' : 'password'}
            onSubmitEditing={valid ? submit : undefined}
          />
          <ErrorText>{error}</ErrorText>
          {notice ? <Body style={{ color: colors.sage }}>{notice}</Body> : null}
          <PrimaryButton label={mode === 'signIn' ? 'Sign in' : 'Create account'} onPress={submit} disabled={!valid} busy={busy} />
          {mode === 'signIn' && (
            <Pressable accessibilityRole="button" onPress={forgot} style={{ alignSelf: 'center', padding: 12 }}>
              <Text style={s.link}>Forgot password</Text>
            </Pressable>
          )}
        </View>
        <Pressable accessibilityRole="link" onPress={() => setShowPrivacy(true)} style={{ alignSelf: 'center', padding: 12, marginTop: 'auto' }}>
          <Text style={[s.link, { color: colors.muted }]}>Privacy policy</Text>
        </Pressable>
        <PrivacySheet visible={showPrivacy} onClose={() => setShowPrivacy(false)} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const useStyles = makeStyles((colors) => ({
  wrap: { flexGrow: 1, paddingHorizontal: 24, alignItems: 'center', backgroundColor: colors.cream },
  switcher: { flexDirection: 'row', alignSelf: 'stretch', backgroundColor: colors.paperWarm, borderRadius: 24, padding: 4, marginBottom: 18 },
  switchItem: { flex: 1, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  switchOn: { backgroundColor: colors.paper },
  switchText: { fontFamily: fonts.bodyBold, fontSize: 14, color: colors.muted },
  link: { fontFamily: fonts.bodyBold, fontSize: 14, color: colors.sage },
}));
