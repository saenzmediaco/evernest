import { ScreenIn } from '../components/Motion';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, Share, Text, View } from 'react-native';
import { Dialog } from '../lib/dialog';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BottomBar, useBottomBarSpace } from '../components/BottomBar';
import { GearIcon } from '../components/Icons';
import { AboutCard } from '../components/AboutCard';
import { Body, ErrorText, Field, PrimaryButton, Title } from '../components/ui';
import { useApp } from '../lib/AppContext';
import { usePlan } from '../lib/PlanContext';
import {
  cancelInvite,
  canEdit,
  createInvite,
  listMembers,
  listOpenInvites,
  removeMember,
  nestTitle,
  type Invite,
  type Member,
  type Role,
} from '../lib/data';
import { formatDate } from '../lib/dates';
import { fonts, lift } from '../theme';
import { makeStyles, useTheme } from '../lib/ThemeContext';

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
  const barSpace = useBottomBarSpace();
  const { child, userId, myName, reloadChildren } = useApp();
  const plan = usePlan();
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
    if (inviteRole === 'family' && !plan.allow('family')) return;
    setInviting(true);
    setError('');
    try {
      const inv = await createInvite(child!.id, inviteRole, inviteFor.trim());
      setInviteFor('');
      setInvites((list) => [inv, ...list]);
      shareInvite(inv);
    } catch (e) {
      if (plan.handleError(e)) return;
      setError(e instanceof Error ? e.message : 'Could not create the invite.');
    } finally {
      setInviting(false);
    }
  }

  function confirmCancelInvite(inv: Invite) {
    Dialog.alert('Cancel this invite?', `The code ${inv.code} will stop working.`, [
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
    Dialog.alert(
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
      <ScreenIn>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 20, paddingTop: insets.top + 20, paddingBottom: barSpace, gap: 14 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <Text style={s.small}>Sharing</Text>
            <Pressable accessibilityRole="button" accessibilityLabel="Settings" onPress={() => router.push('/settings')} style={s.gear}>
              <GearIcon />
            </Pressable>
          </View>
          <Title style={{ marginTop: -10 }}>{nestTitle(child)}</Title>
          <Body muted>
            Only people in this nest can see {child.name}’s milestones. Co-parents can add and edit; family can view, heart and leave notes.
          </Body>
          <ErrorText>{error}</ErrorText>

          <AboutCard child={child} />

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
              <Body muted>You’ll get an 8-letter code to send by text, WhatsApp or email. It works once and lasts 3 days.</Body>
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

          <Pressable accessibilityRole="button" onPress={() => router.push('/settings')} style={s.settingsLink}>
            <Text style={s.settingsText}>Your name, colors, {child.name}’s details and sign out are in Settings</Text>
            <Text style={s.settingsArrow}>›</Text>
          </Pressable>
        </ScrollView>
      </KeyboardAvoidingView>
      </ScreenIn>
      <BottomBar active="family" />
    </View>
  );
}

const useStyles = makeStyles((colors, mode) => ({
  small: { ...fonts.body, fontSize: 13, color: colors.muted, lineHeight: 18 },
  label: { ...fonts.bodyBold, fontSize: 13, color: colors.muted },
  h2: { ...fonts.display, fontSize: 19, color: colors.ink },
  card: { ...lift(mode), padding: 18, borderRadius: 24, backgroundColor: colors.paper, gap: 12 },
  member: { ...lift(mode), flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, borderRadius: 22, backgroundColor: colors.paper },
  avatar: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  avatarText: { ...fonts.bodyBold, fontSize: 16, color: colors.ink },
  memberName: { ...fonts.bodyBold, fontSize: 15, color: colors.ink },
  textBtn: { minHeight: 44, paddingHorizontal: 8, justifyContent: 'center' },
  removeText: { ...fonts.bodyBold, fontSize: 13, color: colors.danger },
  shareText: { ...fonts.bodyBold, fontSize: 13, color: colors.sageDark },
  swatches: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  swatch: { width: '31%', flexGrow: 1, padding: 10, gap: 8, borderRadius: 16, borderWidth: 2 },
  dot: { width: 14, height: 14, borderRadius: 7 },
  swatchName: { ...fonts.bodyBold, fontSize: 13 },
  phoneLabel: { ...fonts.bodyBold, fontSize: 14, color: colors.ink, marginTop: 4 },
  choice: { flex: 1, minHeight: 48, borderRadius: 24, borderWidth: 1.5, borderColor: colors.line, backgroundColor: colors.paper, alignItems: 'center', justifyContent: 'center' },
  choiceText: { ...fonts.bodySemi, fontSize: 14, color: colors.ink },
  invite: { flexDirection: 'row', alignItems: 'center', gap: 4, padding: 12, borderRadius: 18, backgroundColor: colors.paperWarm },
  gear: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.paperWarm, alignItems: 'center', justifyContent: 'center' },
  settingsLink: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 16, borderRadius: 22, backgroundColor: colors.paperWarm },
  settingsText: { flex: 1, ...fonts.bodySemi, fontSize: 14, color: colors.ink },
  settingsArrow: { ...fonts.display, fontSize: 24, color: colors.sageDark },
  code: { ...fonts.bodyBold, fontSize: 20, letterSpacing: 3, color: colors.ink },
}));
