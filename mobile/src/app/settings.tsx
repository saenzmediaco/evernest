import { router } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Linking, Platform, Pressable, ScrollView, Switch, Text, View } from 'react-native';
import { Dialog } from '../lib/dialog';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BackIcon, LockIcon } from '../components/Icons';
import { Body, DateField, Field, PrimaryButton, SecondaryButton, Title } from '../components/ui';
import { useApp } from '../lib/AppContext';
import { canEdit, deleteAccount, setChildTheme, setMyName, updateChild } from '../lib/data';
import { todayISO } from '../lib/dates';
import { makeStyles, useTheme, type Appearance } from '../lib/ThemeContext';
import { fonts, lift } from '../theme';
import { categoryColorsFor, FREE_SCHEMES, SCHEMES } from '../themes';
import { Logo } from '../components/Logo';
import { PrivacySheet } from '../components/PrivacyView';
import { openPlus, usePlan } from '../lib/PlanContext';

/** Settings: this child's colors and details, this phone's light or dark, and your account. */
export default function Settings() {
  const s = useStyles();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const { child, userId, session, myName, setMyNameLocal, signOut } = useApp();
  const [showPrivacy, setShowPrivacy] = useState(false);
  if (!child) return null;
  const editor = canEdit(child.role);

  return (
    <View style={{ flex: 1, backgroundColor: colors.cream }}>
      <PrivacySheet visible={showPrivacy} onClose={() => setShowPrivacy(false)} />
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 20, paddingTop: insets.top + 8, paddingBottom: insets.bottom + 32, gap: 14 }}>
          <View style={s.top}>
            <Pressable accessibilityRole="button" accessibilityLabel="Back" onPress={() => router.back()} style={s.back}>
              <BackIcon />
            </Pressable>
            <Title>Settings</Title>
          </View>

          {editor && <PlusCard />}

          <Colors />

          {editor && <ChildDetails key={child.id} />}

          <View style={s.card}>
            <Text style={s.h2}>You</Text>
            <NameEditor
              initial={myName ?? ''}
              onSave={async (n) => {
                if (!userId) return;
                await setMyName(userId, n);
                setMyNameLocal(n);
              }}
            />
            <Body muted>Signed in as {session?.user.email}</Body>
          </View>

          <View style={s.card}>
            <Text style={s.h2}>Nests</Text>
            <Body muted>Start a nest for another child, or join one with an invite code.</Body>
            <SecondaryButton label="Add or join another nest" onPress={() => router.push('/setup')} />
          </View>

          <SecondaryButton
            label="Sign out"
            color={colors.muted}
            onPress={() =>
              Dialog.alert('Sign out?', 'Your milestones stay saved. Sign back in any time to see them.', [
                { text: 'Cancel', style: 'cancel' },
                { text: 'Sign out', style: 'destructive', onPress: signOut },
              ])
            }
          />

          <DeleteAccount onDeleted={signOut} />

          <Pressable accessibilityRole="link" onPress={() => setShowPrivacy(true)} style={{ alignSelf: 'center', padding: 8 }}>
            <Text style={s.footLink}>Privacy policy</Text>
          </Pressable>

          <Logo color={colors.muted} size={34} style={{ alignSelf: 'center', marginTop: 18, opacity: 0.8 }} />
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

/** Deletes the account for good, after two confirmations. Apple requires this inside the app. */
function DeleteAccount({ onDeleted }: { onDeleted: () => Promise<void> }) {
  const s = useStyles();
  const { colors } = useTheme();
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');

  async function run() {
    setBusy(true);
    setMsg('');
    try {
      await deleteAccount();
      await onDeleted();
    } catch (e) {
      setMsg(e instanceof Error ? e.message : 'Couldn’t delete your account.');
      setBusy(false);
    }
  }

  function confirm() {
    Dialog.alert(
      'Delete your account?',
      'Nests you started go to their co-parent if they have one. Otherwise the nest and every photo, video, story and letter in it are deleted forever. You’ll also leave every nest you joined.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Continue',
          style: 'destructive',
          onPress: () =>
            Dialog.alert('This can’t be undone', 'Delete your EverNest account and its memories now?', [
              { text: 'Keep my account', style: 'cancel' },
              { text: 'Delete forever', style: 'destructive', onPress: run },
            ]),
        },
      ],
    );
  }

  return (
    <View style={{ gap: 6 }}>
      <Pressable accessibilityRole="button" onPress={busy ? undefined : confirm} style={{ alignSelf: 'center', padding: 8 }}>
        <Text style={[s.footLink, { color: colors.danger, textDecorationLine: 'underline' }]}>{busy ? 'Deleting…' : 'Delete account'}</Text>
      </Pressable>
      {msg ? <Body style={{ color: colors.danger, textAlign: 'center' }}>{msg}</Body> : null}
    </View>
  );
}

/** EverNest Plus: what plan this is, a way in, restore, and (before launch) a free-plan preview. */
function PlusCard() {
  const s = useStyles();
  const { colors } = useTheme();
  const plan = usePlan();
  const live = !!plan.info?.live;
  const status = plan.previewFree
    ? 'Previewing the free plan. Limits and the Plus screen work as they will after launch.'
    : !live
      ? 'Everyone has Plus for free until EverNest is in the App Store.'
      : plan.plus
        ? plan.info?.source === 'lifetime'
          ? 'Founding family: Plus forever.'
          : plan.info?.own
            ? plan.info?.expires_at
              ? `${plan.info.will_renew ? 'Renews' : 'Ends'} ${new Date(plan.info.expires_at).toLocaleDateString()}.`
              : 'Active.'
            : 'Included through your co-parent.'
        : 'Free plan. Plus adds video, more children, recaps and Ask.';
  return (
    <View style={s.card}>
      <Text style={s.h2}>EverNest Plus</Text>
      <Body muted>{status}</Body>
      {plan.plus && plan.active && plan.info?.own ? (
        <SecondaryButton label="Manage subscription" onPress={() => Linking.openURL('https://apps.apple.com/account/subscriptions').catch(() => {})} />
      ) : (
        <PrimaryButton label="See EverNest Plus" onPress={() => openPlus('settings')} />
      )}
      {!live && (
        <View style={s.previewRow}>
          <View style={{ flex: 1 }}>
            <Text style={s.choiceText}>Preview the free plan</Text>
            <Text style={s.previewHint}>Test mode for you only. Nothing is charged or changed for others.</Text>
          </View>
          <Switch value={plan.previewFree} onValueChange={plan.setPreviewFree} trackColor={{ true: colors.sage }} accessibilityLabel="Preview the free plan" />
        </View>
      )}
    </View>
  );
}

/** This nest's color scheme (parents choose; everyone sees it) and this phone's light or dark setting. */
function Colors() {
  const s = useStyles();
  const { colors, scheme, mode, appearance, setAppearance } = useTheme();
  const { child, reloadChildren } = useApp();
  const plan = usePlan();
  const [saving, setSaving] = useState<string | null>(null);
  const [msg, setMsg] = useState('');
  if (!child) return null;
  const editor = canEdit(child.role);

  async function pick(id: string) {
    if (!child || id === scheme.id || saving) return;
    if (!plan.allow('theme', { themeId: id })) return;
    setSaving(id);
    setMsg('');
    try {
      await setChildTheme(child.id, id);
      await reloadChildren(child.id);
    } catch (e) {
      setMsg(e instanceof Error ? e.message : 'Couldn’t change the colors.');
    } finally {
      setSaving(null);
    }
  }

  return (
    <View style={s.card}>
      <Text style={s.h2}>Colors</Text>
      <Body muted>{editor ? `Pick ${child.name}’s colors. Everyone in this nest sees them.` : `${child.name}’s colors are picked by the parents.`}</Body>
      <View style={s.swatches}>
        {/* Free themes first, then the Plus ones */}
        {[...SCHEMES].sort((a, b) => Number(!FREE_SCHEMES.includes(a.id)) - Number(!FREE_SCHEMES.includes(b.id))).map((sc) => {
          const on = sc.id === scheme.id;
          const locked = !plan.plus && !FREE_SCHEMES.includes(sc.id) && !on;
          const p = sc[mode];
          const cats = categoryColorsFor(sc, mode);
          return (
            <Pressable
              key={sc.id}
              accessibilityRole="radio"
              accessibilityState={{ checked: on, disabled: !editor }}
              accessibilityLabel={`${sc.name}: ${sc.blurb}`}
              disabled={!editor || !!saving}
              onPress={() => pick(sc.id)}
              style={[s.swatch, { backgroundColor: p.cream, borderColor: on ? colors.ink : colors.line }, !editor && !on && { opacity: 0.45 }]}
            >
              <View style={{ flexDirection: 'row', gap: 4 }}>
                <View style={[s.dot, { backgroundColor: p.sage }]} />
                <View style={[s.dot, { backgroundColor: p.coral }]} />
                <View style={[s.dot, { backgroundColor: cats.Growth.fill }]} />
                <View style={[s.dot, { backgroundColor: cats.Other.fill }]} />
              </View>
              <Text style={[s.swatchName, { color: p.ink }]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75}>
                {saving === sc.id ? 'Saving…' : sc.name}
              </Text>
              {/* Plus themes get a small lock in the corner, so every tile stays the same size */}
              {locked && editor ? (
                <View style={s.lock} accessibilityLabel="Plus">
                  <LockIcon size={12} color={p.muted} />
                </View>
              ) : null}
            </Pressable>
          );
        })}
      </View>
      {msg ? <Body style={{ color: colors.danger }}>{msg}</Body> : null}
      <Text style={s.phoneLabel}>On this phone</Text>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        {(
          [
            ['system', 'Match phone'],
            ['light', 'Light'],
            ['dark', 'Dark'],
          ] as [Appearance, string][]
        ).map(([k, label]) => (
          <Pressable
            key={k}
            accessibilityRole="radio"
            accessibilityState={{ checked: appearance === k }}
            onPress={() => setAppearance(k)}
            style={[s.choice, appearance === k && { borderColor: colors.sage, backgroundColor: colors.sageSoft }]}
          >
            <Text style={s.choiceText}>{label}</Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

function ChildDetails() {
  const s = useStyles();
  const { colors } = useTheme();
  const { child, reloadChildren } = useApp();
  const [name, setName] = useState(child?.name ?? '');
  const [birth, setBirth] = useState(child?.birthdate ?? todayISO());
  const [family, setFamily] = useState(child?.family_name ?? '');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  if (!child) return null;
  const changed = name.trim() !== child.name || birth !== child.birthdate || family.trim() !== (child.family_name ?? '');
  return (
    <View style={s.card}>
      <Text style={s.h2}>{child.name}’s details</Text>
      <Field label="First name" value={name} onChangeText={(t) => { setName(t); setMsg(''); }} autoCapitalize="words" maxLength={80} />
      <Field label="Family last name" value={family} onChangeText={(t) => { setFamily(t); setMsg(''); }} placeholder="e.g. Saenz, for “The Saenz Nest”" autoCapitalize="words" maxLength={60} />
      <DateField label="Birthday" value={birth} onChange={(d) => { setBirth(d); setMsg(''); }} maximumDate={new Date()} />
      {msg ? <Body style={{ color: msg === 'Saved.' ? colors.sage : colors.danger }}>{msg}</Body> : null}
      <PrimaryButton
        label="Save details"
        disabled={!changed || !name.trim()}
        busy={busy}
        onPress={async () => {
          setBusy(true);
          try {
            await updateChild(child, name.trim(), birth, family.trim());
            await reloadChildren(child.id);
            setMsg('Saved.');
          } catch (e) {
            setMsg(e instanceof Error ? e.message : 'Could not save.');
          } finally {
            setBusy(false);
          }
        }}
      />
      <SecondaryButton label="Sizes and interests" onPress={() => router.push('/about')} />
    </View>
  );
}

function NameEditor({ initial, onSave }: { initial: string; onSave: (n: string) => Promise<void> }) {
  const { colors } = useTheme();
  const [name, setName] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const changed = name.trim() !== initial && name.trim().length > 0;
  return (
    <View style={{ gap: 10 }}>
      <Field label="Your name, as family sees it" value={name} onChangeText={(t) => { setName(t); setMsg(''); }} placeholder="e.g. Gigi" autoCapitalize="words" maxLength={60} />
      {msg ? <Body style={{ color: msg === 'Saved.' ? colors.sage : colors.danger }}>{msg}</Body> : null}
      {changed && (
        <PrimaryButton
          label="Save name"
          busy={busy}
          onPress={async () => {
            setBusy(true);
            try {
              await onSave(name.trim());
              setMsg('Saved.');
            } catch (e) {
              setMsg(e instanceof Error ? e.message : 'Could not save.');
            } finally {
              setBusy(false);
            }
          }}
        />
      )}
    </View>
  );
}

const useStyles = makeStyles((colors, mode) => ({
  top: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  back: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.paperWarm, alignItems: 'center', justifyContent: 'center' },
  h2: { ...fonts.display, fontSize: 19, color: colors.ink },
  footLink: { ...fonts.bodyBold, fontSize: 14, color: colors.muted },
  card: { ...lift(mode), padding: 18, borderRadius: 24, backgroundColor: colors.paper, gap: 12 },
  swatches: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  swatch: { width: '31%', height: 74, padding: 10, gap: 8, borderRadius: 16, borderWidth: 2, justifyContent: 'center' },
  lock: { position: 'absolute', top: 8, right: 8 },
  dot: { width: 14, height: 14, borderRadius: 7 },
  swatchName: { ...fonts.bodyBold, fontSize: 13 },
  phoneLabel: { ...fonts.bodyBold, fontSize: 14, color: colors.ink, marginTop: 4 },
  choice: { flex: 1, minHeight: 48, borderRadius: 24, borderWidth: 1.5, borderColor: colors.line, backgroundColor: colors.paper, alignItems: 'center', justifyContent: 'center' },
  previewRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingTop: 4 },
  previewHint: { ...fonts.body, fontSize: 12, color: colors.muted, lineHeight: 16 },
  choiceText: { ...fonts.bodySemi, fontSize: 14, color: colors.ink },
}));
