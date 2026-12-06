import { router, useFocusEffect } from 'expo-router';
import { ListSkeleton } from '../components/Skeleton';
import { useCallback, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BackIcon, EnvelopeIcon, LockIcon, PenIcon } from '../components/Icons';
import { Illustration } from '../components/Illustration';
import { ErrorText, PrimaryButton } from '../components/ui';
import { useApp } from '../lib/AppContext';
import { usePlan } from '../lib/PlanContext';
import { listLetters, listSealedLetters, type Letter, type SealedLetter } from '../lib/data';
import { formatDate, todayISO } from '../lib/dates';
import { listLetterDrafts, type LetterDraft } from '../lib/drafts';
import { fonts, lift } from '../theme';
import { makeStyles, useTheme } from '../lib/ThemeContext';

/** Letters to the child: opened ones to read, your own sealed ones, and who else has one waiting. */
export default function Letters() {
  const s = useStyles();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const { child, userId } = useApp();
  const plan = usePlan();
  const [letters, setLetters] = useState<Letter[] | null>(null);
  const [sealed, setSealed] = useState<SealedLetter[]>([]);
  const [error, setError] = useState('');
  const [drafts, setDrafts] = useState<LetterDraft[]>([]);

  useFocusEffect(
    useCallback(() => {
      if (!child) return;
      setError('');
      listLetterDrafts(child.id).then(setDrafts);
      Promise.all([listLetters(child.id), listSealedLetters(child.id)])
        .then(([l, s]) => {
          setLetters(l);
          setSealed(s);
        })
        .catch(() => {
          setLetters([]);
          setError('Letters need a one-time database update (step 4). Run 004_letters_sharing.sql in Supabase.');
        });
    }, [child]),
  );

  if (!child) return null;
  const today = todayISO();
  const opened = (letters ?? []).filter((l) => l.open_on <= today);
  const mine = (letters ?? []).filter((l) => l.open_on > today && l.author_id === userId);
  const others = sealed.filter((l) => l.author_id !== userId);
  const open = (id: string) => router.push({ pathname: '/letter/[id]', params: { id } });

  return (
    <View style={{ flex: 1, backgroundColor: colors.cream }}>
      <ScrollView contentContainerStyle={{ padding: 18, paddingTop: insets.top + 8, paddingBottom: insets.bottom + 28, gap: 12 }}>
        <View style={s.top}>
          <Pressable accessibilityRole="button" accessibilityLabel="Back" onPress={() => router.back()} style={s.back}>
            <BackIcon />
          </Pressable>
          <Text accessibilityRole="header" style={s.h1}>Letters to {child.name}</Text>
        </View>
        <Text style={s.hint}>Write a letter now and seal it until a date you pick, like a birthday. Until then, only you can read it.</Text>
        <PrimaryButton label="Write a letter" onPress={() => plan.allow('letter') && open('new')} />
        <ErrorText>{error}</ErrorText>
        {letters === null ? <View style={{ marginTop: 24 }}><ListSkeleton /></View> : null}

        {drafts.length ? <Text style={s.h2}>Drafts</Text> : null}
        {drafts.map((d) => (
          <Pressable
            key={d.id}
            accessibilityRole="button"
            accessibilityLabel={`Draft: ${d.title || 'untitled letter'}. Tap to keep writing.`}
            onPress={() => router.push({ pathname: '/letter/[id]', params: { id: 'new', draft: d.id } })}
            style={({ pressed }) => [s.card, s.cardDraft, pressed && { opacity: 0.85 }]}
          >
            <View style={s.iconWrap}><PenIcon size={18} color={colors.muted} /></View>
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={s.title} numberOfLines={1}>{d.title || d.body.trim().split('\n')[0] || 'Untitled letter'}</Text>
              <Text style={s.hint}>Draft · edited {formatDate(d.updatedAt.slice(0, 10))} · not sealed yet</Text>
            </View>
          </Pressable>
        ))}

        {letters !== null && !error && drafts.length + opened.length + mine.length + others.length === 0 ? (
          <View style={s.empty}>
            <Illustration name="envelope" size={110} tinted={false} />
            <Text style={s.emptyTitle}>No letters yet</Text>
            <Text style={[s.hint, { textAlign: 'center' }]}>A few lines for {child.name} to read on their 1st or 18th birthday is a lovely place to start.</Text>
          </View>
        ) : null}

        {opened.length ? <Text style={s.h2}>Ready to read</Text> : null}
        {opened.map((l) => (
          <Pressable key={l.id} accessibilityRole="button" onPress={() => open(l.id)} style={({ pressed }) => [s.card, s.cardOpen, pressed && { opacity: 0.85 }]}>
            <View style={s.iconWrap}><EnvelopeIcon size={20} color="#F06455" /></View>
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={s.title} numberOfLines={1}>{l.title || 'A letter'}</Text>
              <Text style={s.hint}>From {l.author_id === userId ? 'you' : l.author_name} · opened {formatDate(l.open_on)}</Text>
            </View>
          </Pressable>
        ))}

        {mine.length ? <Text style={s.h2}>Your sealed letters</Text> : null}
        {mine.map((l) => (
          <Pressable key={l.id} accessibilityRole="button" onPress={() => open(l.id)} style={({ pressed }) => [s.card, pressed && { opacity: 0.85 }]}>
            <View style={s.iconWrap}><LockIcon size={19} color={colors.muted} /></View>
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={s.title} numberOfLines={1}>{l.title || 'A letter'}</Text>
              <Text style={s.hint}>Opens {formatDate(l.open_on)} · {l.audience === 'family' ? 'for the whole family' : 'for parents'}</Text>
            </View>
          </Pressable>
        ))}

        {others.length ? <Text style={s.h2}>Waiting to open</Text> : null}
        {others.map((l) => (
          <View key={l.id} style={s.card}>
            <View style={s.iconWrap}><LockIcon size={19} color={colors.muted} /></View>
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={s.title}>A letter from {l.author_name}</Text>
              <Text style={s.hint}>Sealed until {formatDate(l.open_on)}</Text>
            </View>
          </View>
        ))}
      </ScrollView>
    </View>
  );
}

const useStyles = makeStyles((colors, mode) => ({
  top: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  back: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.paperWarm, alignItems: 'center', justifyContent: 'center' },
  h1: { flex: 1, ...fonts.display, fontSize: 26, color: colors.ink },
  h2: { ...fonts.display, fontSize: 19, color: colors.ink, marginTop: 10 },
  hint: { ...fonts.body, fontSize: 13, color: colors.muted, lineHeight: 19 },
  card: { ...lift(mode), flexDirection: 'row', alignItems: 'center', gap: 12, padding: 16, borderRadius: 22, backgroundColor: colors.paper, borderWidth: 2, borderColor: colors.line },
  cardOpen: { borderColor: colors.coral, backgroundColor: colors.letter },
  cardDraft: { borderStyle: 'dashed' },
  iconWrap: { width: 40, height: 40, borderRadius: 20, backgroundColor: colors.paperWarm, alignItems: 'center', justifyContent: 'center' },
  title: { ...fonts.heading, fontSize: 17, color: colors.ink },
  empty: { ...lift(mode), alignItems: 'center', gap: 6, padding: 24, borderRadius: 22, backgroundColor: colors.paper, marginTop: 6 },
  emptyEmoji: { fontSize: 34 },
  emptyTitle: { ...fonts.display, fontSize: 20, color: colors.ink },
}));
