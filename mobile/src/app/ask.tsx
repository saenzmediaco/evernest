import { router, useLocalSearchParams } from 'expo-router';
import { type ComponentRef, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BackIcon } from '../components/Icons';
import { MomentRow } from '../components/MomentRow';
import { useApp } from '../lib/AppContext';
import { usePlan } from '../lib/PlanContext';
import { askMemories, type AskTurn, getMilestonesByIds, type Milestone } from '../lib/data';
import { todayISO } from '../lib/dates';
import { fonts, lift } from '../theme';
import { makeStyles, useTheme } from '../lib/ThemeContext';

type Turn = { role: 'user' | 'assistant'; text: string; moments?: Milestone[]; error?: boolean; found?: boolean };

/** Ask questions about the saved moments. Answers come only from what the family saved, with links to the moments. */
export default function Ask() {
  const s = useStyles();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const { child, userId } = useApp();
  const plan = usePlan();
  const params = useLocalSearchParams<{ q?: string }>();
  const [turns, setTurns] = useState<Turn[]>([]);
  const [draft, setDraft] = useState('');
  const [busy, setBusy] = useState(false);
  const scroller = useRef<ComponentRef<typeof ScrollView>>(null);
  const asked = useRef(false);

  const name = child?.name ?? 'your child';
  const examples = [
    `When did ${name} first crawl?`,
    'Find memories with Grandma',
    'What happened last summer?',
    `Write a short story about ${name}’s first year`,
  ];

  async function ask(question: string) {
    const q = question.trim();
    if (!child || !q || busy) return;
    if (!plan.allow('ask')) return;
    const history: AskTurn[] = turns.filter((t) => !t.error).map((t) => ({ role: t.role, content: t.text }));
    setTurns((list) => [...list, { role: 'user', text: q }]);
    setDraft('');
    setBusy(true);
    try {
      const res = await askMemories(child.id, q, history, todayISO());
      const moments = await getMilestonesByIds(res.moment_ids, userId ?? undefined).catch(() => []);
      setTurns((list) => [...list, { role: 'assistant', text: res.answer, moments, found: res.found }]);
    } catch (e) {
      if (plan.handleError(e)) {
        setTurns((list) => list.slice(0, -1));
        setDraft(q);
        return;
      }
      setTurns((list) => [...list, { role: 'assistant', text: e instanceof Error ? e.message : 'Something went wrong. Please try again.', error: true }]);
    } finally {
      setBusy(false);
    }
  }

  // A question passed in from the Sheet is asked straight away, once.
  useEffect(() => {
    if (asked.current || typeof params.q !== 'string' || !params.q.trim()) return;
    asked.current = true;
    ask(params.q);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params.q]);

  if (!child) return null;

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: colors.cream }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <View style={[s.top, { paddingTop: insets.top + 8 }]}>
        <Pressable accessibilityRole="button" accessibilityLabel="Back" onPress={() => router.back()} style={s.back}>
          <BackIcon />
        </Pressable>
        <View style={{ flex: 1 }}>
          <Text accessibilityRole="header" style={s.h1}>Ask about {name}</Text>
          <Text style={s.sub}>Answers come only from the moments you’ve saved.</Text>
        </View>
      </View>

      <ScrollView
        ref={scroller}
        onContentSizeChange={() => scroller.current?.scrollToEnd({ animated: true })}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ padding: 18, gap: 12, paddingBottom: 24 }}
      >
        {turns.length === 0 && (
          <View style={{ gap: 8 }}>
            <Text style={s.label}>Try asking</Text>
            {examples.map((e) => (
              <Pressable key={e} accessibilityRole="button" onPress={() => ask(e)} style={s.example}>
                <Text style={s.exampleText}>{e}</Text>
              </Pressable>
            ))}
          </View>
        )}
        {turns.map((t, i) =>
          t.role === 'user' ? (
            <View key={i} style={s.mine}>
              <Text style={s.mineText}>{t.text}</Text>
            </View>
          ) : (
            <View key={i} style={{ gap: 8 }}>
              <View style={[s.theirs, t.error && { backgroundColor: colors.peach }]}>
                <Text style={[s.theirsText, t.error && { color: colors.danger }]} accessibilityLiveRegion="polite">
                  {t.text}
                </Text>
              </View>
              {t.moments?.length ? (
                <View style={{ gap: 8 }}>
                  {t.moments.map((m) => (
                    <MomentRow key={m.id} m={m} birth={child.birthdate} />
                  ))}
                </View>
              ) : null}
            </View>
          ),
        )}
        {busy && (
          <View style={[s.theirs, { flexDirection: 'row', gap: 8, alignItems: 'center' }]}>
            <ActivityIndicator color={colors.sage} />
            <Text style={s.theirsText}>Looking through the memories…</Text>
          </View>
        )}
      </ScrollView>

      <View style={[s.compose, { paddingBottom: Math.max(insets.bottom, 12) }]}>
        <TextInput
          accessibilityLabel="Your question"
          value={draft}
          onChangeText={setDraft}
          placeholder={`Ask about ${name}’s memories…`}
          placeholderTextColor={colors.muted}
          multiline
          maxLength={1000}
          style={s.input}
        />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Ask"
          onPress={() => ask(draft)}
          disabled={!draft.trim() || busy}
          style={[s.send, (!draft.trim() || busy) && { backgroundColor: colors.sageDisabled }]}
        >
          <Text style={s.sendText}>Ask</Text>
        </Pressable>
      </View>
    </KeyboardAvoidingView>
  );
}

const useStyles = makeStyles((colors, mode) => ({
  top: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 18, paddingBottom: 8 },
  back: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.paperWarm, alignItems: 'center', justifyContent: 'center' },
  h1: { ...fonts.display, fontSize: 24, color: colors.ink },
  sub: { ...fonts.body, fontSize: 13, color: colors.muted },
  label: { ...fonts.bodyBold, fontSize: 13, color: colors.muted },
  example: { padding: 14, borderRadius: 20, borderWidth: 2, borderStyle: 'dashed', borderColor: colors.sage, backgroundColor: colors.paper },
  exampleText: { ...fonts.bodySemi, fontSize: 15, color: colors.ink },
  mine: { alignSelf: 'flex-end', maxWidth: '85%', padding: 12, paddingHorizontal: 16, borderRadius: 20, borderBottomRightRadius: 6, backgroundColor: colors.sage },
  mineText: { ...fonts.bodySemi, fontSize: 15, color: colors.onSage, lineHeight: 21 },
  theirs: { ...lift(mode), alignSelf: 'flex-start', maxWidth: '92%', padding: 14, borderRadius: 20, borderBottomLeftRadius: 6, backgroundColor: colors.paper },
  theirsText: { ...fonts.body, fontSize: 15, color: colors.ink, lineHeight: 22 },
  compose: { flexDirection: 'row', alignItems: 'flex-end', gap: 8, paddingHorizontal: 14, paddingTop: 10, backgroundColor: colors.cream, borderTopWidth: 1, borderTopColor: colors.line },
  input: { flex: 1, minHeight: 46, maxHeight: 120, paddingHorizontal: 16, paddingTop: 12, paddingBottom: 12, borderRadius: 23, borderWidth: 1.5, borderColor: colors.line, backgroundColor: colors.paper, ...fonts.body, fontSize: 16, color: colors.ink },
  send: { height: 46, paddingHorizontal: 20, borderRadius: 23, backgroundColor: colors.sage, alignItems: 'center', justifyContent: 'center' },
  sendText: { ...fonts.bodyBold, fontSize: 15, color: colors.onSage },
}));
