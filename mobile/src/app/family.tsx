import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, Pressable, ScrollView, Share, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BottomBar } from '../components/BottomBar';
import { Body, DateField, ErrorText, Field, PrimaryButton, SecondaryButton, Title } from '../components/ui';
import { useApp } from '../lib/AppContext';
import {
  cancelInvite,
  canEdit,
  createInvite,
  listMembers,
  listOpenInvites,
  removeMember,
  setChildTheme,
  setMyName,
  nestTitle,
  updateChild,
  type Invite,
  type Member,
  type Role,
} from '../lib/data';
import { formatDate, todayISO } from '../lib/dates';
import { fonts } from '../theme';
import { makeStyles, useTheme, type Appearance } from '../lib/ThemeContext';
import { CATEGORY_COLORS, SCHEMES, VIVID_CATEGORY_COLORS } from '../themes';

const ROLE_LABEL: Record<Role, string> = {
  owner: 'Parent · started this nest',
  coparent: 'Co-parent · can add and edit',
  family: 'Family · can view, heart and leave notes',
};

/** Sharing: who is in this nest, invites, the child's details, and your account. */
export default function Family() {
  const s = useStyles();
  const { colors, toneFor } = useTheme();
  const insets = useSafeAreaInsets();
  const { child, userId, session, myName, setMyNameLocal, reloadChildren, signOut } = useApp();
  const editor = canEdit(child?.role);
  const owner = child?.role === 'owner';

  const [members, setMembers] = useState<Member[]>([]);
  const [invites, setInvites] = useState<Invite[]>([]);
  const [inviteRole, setInviteRole] = useState<'coparent' | 'family'>('family');
  const [inviteFor, setInviteFor] = useState('');
  const [inviting, setInviting] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    if (!child) return;
    try {
      const [mm, ii] = await Promise.all([listMembers(child.id), editor ? listOpenInvites(child.id) : Promise.resolve([])]);
      setMembers(mm);
      setInvites(ii);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    }
  }, [child, editor]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  if (!child) return null;

  function shareInvite(inv: Invite) {
    const who = inv.role === 'coparent' ? 'as a co-parent' : 'to see';
    Share.share({
      message:
        `You're invited ${who} ${child!.name}'s milestones on EverNest. ` +
        `Open EverNest, create an account, choose "I have an invite code" and enter: ${inv.code}\n` +
        `(The code works once and expires on ${formatDate(inv.expires_at.slice(0, 10))}.)`,
    }).catch(() => {});
  }

  async function makeInvite() {
    setInviting(true);
    setError('');
    try {
      const inv = await createInvite(child!.id, inviteRole, inviteFor.trim());
      setInviteFor('');
      setInvites((list) => [inv, ...list]);
      shareInvite(inv);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not create the invite.');
    } finally {
      setInviting(false);
    }
  }

  function confirmCancelInvite(inv: Invite) {
    Alert.alert('Cancel this invite?', `The code ${inv.code} will stop working.`, [
      { text: 'Keep it', style: 'cancel' },
      {
        text: 'Cancel invite',
        style: 'destructive',
        onPress: async () => {
          try {
            await cancelInvite(inv.id);
            setInvites((list) => list.filter((x) => x.id !== inv.id));
          } catch (e) {
            setError(e instanceof Error ? e.message : 'Could not cancel the invite.');
          }
        },
      },
    ]);
  }

  function confirmRemove(mem: Member) {
    const leaving = mem.user_id === userId;
    Alert.alert(
      leaving ? `Leave ${nestTitle(child!)}?` : `Remove ${mem.name}?`,
      leaving ? 'You won’t see these milestones anymore unless you’re invited again.' : 'They won’t see these milestones anymore. You can invite them again later.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: leaving ? 'Leave' : 'Remove',
          style: 'destructive',
          onPress: async () => {
            try {
              await removeMember(child!.id, mem.user_id);
              if (leaving) await reloadChildren();
              else setMembers((list) => list.filter((x) => x.user_id !== mem.user_id));
            } catch (e) {
              setError(e instanceof Error ? e.message : 'Could not remove.');
            }
          },
        },
      ],
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: colors.cream }}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 20, paddingTop: insets.top + 20, paddingBottom: 32, gap: 14 }}>
          <Text style={s.small}>Sharing</Text>
          <Title style={{ marginTop: -10 }}>{nestTitle(child)}</Title>
          <Body muted>
            Only people in this nest can see {child.name}’s milestones. Co-parents can add and edit; family can view, heart and leave notes.
          </Body>
          <ErrorText>{error}</ErrorText>

          <View style={{ gap: 10 }}>
            {members.map((mem) => {
              const me = mem.user_id === userId;
              const removable = mem.role !== 'owner' && (owner || me);
              return (
                <View key={mem.user_id} style={s.member}>
                  <View style={[s.avatar, { backgroundColor: toneFor(mem.user_id) }]} importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
                    <Text style={s.avatarText}>{(me ? myName ?? 'Y' : mem.name).charAt(0).toUpperCase()}</Text>
                  </View>
                  <View style={{ flex: 1, minWidth: 0 }}>
                    <Text style={s.memberName}>{me ? `${myName ?? 'You'} (you)` : mem.name}</Text>
                    <Text style={s.small}>{ROLE_LABEL[mem.role]}</Text>
                  </View>
                  {removable && (
                    <Pressable accessibilityRole="button" accessibilityLabel={me ? 'Leave this nest' : `Remove ${mem.name}`} onPress={() => confirmRemove(mem)} style={s.textBtn}>
                      <Text style={s.removeText}>{me ? 'Leave' : 'Remove'}</Text>
                    </Pressable>
                  )}
                </View>
              );
            })}
          </View>

          {editor && (
            <View style={s.card}>
              <Text style={s.h2}>Invite someone</Text>
              <Body muted>You’ll get a 6-letter code to send by text, WhatsApp or email. It works once and lasts 14 days.</Body>
              <Field label="Who is it for? (just for you)" value={inviteFor} onChangeText={setInviteFor} placeholder="e.g. Aunt Lena" maxLength={60} />
              <View style={{ flexDirection: 'row', gap: 8 }}>
                {(owner ? (['coparent', 'family'] as const) : (['family'] as const)).map((r) => (
                  <Pressable
                    key={r}
                    accessibilityRole="radio"
                    accessibilityState={{ checked: inviteRole === r }}
                    onPress={() => setInviteRole(r)}
                    style={[s.choice, inviteRole === r && { borderColor: colors.sage, backgroundColor: colors.sageSoft }]}
                  >
                    <Text style={s.choiceText}>{r === 'coparent' ? 'Co-parent' : 'Family viewer'}</Text>
                  </Pressable>
                ))}
              </View>
              <PrimaryButton label="Create invite and share" onPress={makeInvite} busy={inviting} />

              {invites.length > 0 && <Text style={[s.label, { marginTop: 6 }]}>Waiting to join</Text>}
              {invites.map((inv) => (
                <View key={inv.id} style={s.invite}>
                  <View style={{ flex: 1 }}>
                    <Text style={s.code} selectable>
                      {inv.code}
                    </Text>
                    <Text style={s.small}>
                      {inv.label ? `${inv.label} · ` : ''}
                      {inv.role === 'coparent' ? 'Co-parent' : 'Family'} · until {formatDate(inv.expires_at.slice(0, 10))}
                    </Text>
                  </View>
                  <Pressable accessibilityRole="button" accessibilityLabel={`Share code ${inv.code}`} onPress={() => shareInvite(inv)} style={s.textBtn}>
                    <Text style={s.shareText}>Share</Text>
                  </Pressable>
                  <Pressable accessibilityRole="button" accessibilityLabel={`Cancel code ${inv.code}`} onPress={() => confirmCancelInvite(inv)} style={s.textBtn}>
                    <Text style={s.removeText}>Cancel</Text>
                  </Pressable>
                </View>
              ))}
            </View>
          )}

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
                load();
              }}
            />
            <Body muted>Signed in as {session?.user.email}</Body>
            <SecondaryButton label="Add or join another nest" onPress={() => router.push('/setup')} />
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
      <BottomBar active="family" />
    </View>
  );
}

/** This nest's color scheme (parents choose; everyone sees it) and this phone's light or dark setting. */
function Colors() {
  const s = useStyles();
  const { colors, scheme, mode, appearance, setAppearance } = useTheme();
  const { child, reloadChildren } = useApp();
  const [saving, setSaving] = useState<string | null>(null);
  const [msg, setMsg] = useState('');
  if (!child) return null;
  const editor = canEdit(child.role);

  async function pick(id: string) {
    if (!child || id === scheme.id || saving) return;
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
        {SCHEMES.map((sc) => {
          const on = sc.id === scheme.id;
          const p = sc[mode];
          const cats = (sc.categories === 'vivid' ? VIVID_CATEGORY_COLORS : CATEGORY_COLORS)[mode];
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
              <Text style={[s.swatchName, { color: p.ink }]} numberOfLines={1}>{saving === sc.id ? 'Saving…' : sc.name}</Text>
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

const useStyles = makeStyles((colors) => ({
  small: { fontFamily: fonts.body, fontSize: 13, color: colors.muted, lineHeight: 18 },
  label: { fontFamily: fonts.bodyBold, fontSize: 13, color: colors.muted },
  h2: { fontFamily: fonts.display, fontSize: 19, color: colors.ink },
  card: { padding: 18, borderRadius: 24, backgroundColor: colors.paper, gap: 12 },
  member: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, borderRadius: 22, backgroundColor: colors.paper },
  avatar: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  avatarText: { fontFamily: fonts.bodyBold, fontSize: 16, color: colors.ink },
  memberName: { fontFamily: fonts.bodyBold, fontSize: 15, color: colors.ink },
  textBtn: { minHeight: 44, paddingHorizontal: 8, justifyContent: 'center' },
  removeText: { fontFamily: fonts.bodyBold, fontSize: 13, color: colors.danger },
  shareText: { fontFamily: fonts.bodyBold, fontSize: 13, color: colors.sage },
  swatches: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  swatch: { width: '31%', flexGrow: 1, padding: 10, gap: 8, borderRadius: 16, borderWidth: 2 },
  dot: { width: 14, height: 14, borderRadius: 7 },
  swatchName: { fontFamily: fonts.bodyBold, fontSize: 13 },
  phoneLabel: { fontFamily: fonts.bodyBold, fontSize: 14, color: colors.ink, marginTop: 4 },
  choice: { flex: 1, minHeight: 48, borderRadius: 24, borderWidth: 1.5, borderColor: colors.line, backgroundColor: colors.paper, alignItems: 'center', justifyContent: 'center' },
  choiceText: { fontFamily: fonts.bodySemi, fontSize: 14, color: colors.ink },
  invite: { flexDirection: 'row', alignItems: 'center', gap: 4, padding: 12, borderRadius: 18, backgroundColor: colors.paperWarm },
  code: { fontFamily: fonts.bodyBold, fontSize: 20, letterSpacing: 3, color: colors.ink },
}));
