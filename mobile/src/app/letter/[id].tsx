import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Alert, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BackIcon } from '../../components/Icons';
import { Chip, DateField, ErrorText, Field, Label, PrimaryButton, SecondaryButton } from '../../components/ui';
import { useApp } from '../../lib/AppContext';
import { deleteLetter, getLetter, type Letter, type LocalMedia, saveLetter } from '../../lib/data';
import { formatDate, fromISODate, toISODate, todayISO } from '../../lib/dates';
import { cancelLetterReminder, scheduleLetterReminder } from '../../lib/reminders';
import { fonts } from '../../theme';
import { makeStyles, useTheme } from '../../lib/ThemeContext';

const MAX_PHOTOS = 6;

function addYears(iso: string, n: number): string {
  const d = fromISODate(iso);
  const target = new Date(d.getFullYear() + n, d.getMonth(), 1);
  const last = new Date(target.getFullYear(), target.getMonth() + 1, 0).getDate();
  return toISODate(new Date(target.getFullYear(), target.getMonth(), Math.min(d.getDate(), last)));
}

function tomorrow(): string {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  return toISODate(d);
}

function ordinal(n: number): string {
  const t = n % 100;
  if (t >= 11 && t <= 13) return `${n}th`;
  return `${n}${['th', 'st', 'nd', 'rd'][n % 10] ?? 'th'}`;
}

/** Open-date shortcuts from the child's birthday. */
function presets(birth: string | null): { label: string; date: string }[] {
  const today = todayISO();
  const out: { label: string; date: string }[] = [];
  if (birth) {
    let n = 1;
    while (addYears(birth, n) <= today) n++;
    out.push({ label: n === 1 ? '1st birthday' : `Next birthday (${ordinal(n)})`, date: addYears(birth, n) });
    for (const age of [5, 10, 16, 18, 21]) if (addYears(birth, age) > today && age > n) out.push({ label: `${ordinal(age)} birthday`, date: addYears(birth, age) });
  }
  out.push({ label: 'In 1 year', date: addYears(today, 1) });
  return out;
}

export default function LetterScreen() {
  const s = useStyles();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const { child, userId } = useApp();
  const { id } = useLocalSearchParams<{ id: string }>();
  const isNew = id === 'new';
  const birth = child?.birthdate ?? null;
  const shortcuts = useMemo(() => presets(birth), [birth]);

  const [letter, setLetter] = useState<Letter | null>(null);
  const [loading, setLoading] = useState(!isNew);
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [openOn, setOpenOn] = useState(() => shortcuts.find((p) => p.label === '18th birthday')?.date ?? shortcuts[shortcuts.length - 1].date);
  const [audience, setAudience] = useState<'parents' | 'family'>('parents');
  const [newPhotos, setNewPhotos] = useState<LocalMedia[]>([]);
  const [dropPaths, setDropPaths] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (isNew || !id) return;
    getLetter(id)
      .then((l) => {
        if (!l) {
          setError('This letter isn’t here anymore, or it’s still sealed.');
          return;
        }
        setLetter(l);
        setTitle(l.title);
        setBody(l.body);
        setOpenOn(l.open_on);
        setAudience(l.audience);
      })
      .catch((e) => setError(e instanceof Error ? e.message : 'Couldn’t open this letter.'))
      .finally(() => setLoading(false));
  }, [id, isNew]);

  if (!child) return null;
  const mine = isNew || letter?.author_id === userId;
  const sealed = openOn > todayISO();
  const keptPhotos = (letter?.photo_paths ?? []).map((p, i) => ({ path: p, url: letter?.photo_urls?.[i] ?? null })).filter((p) => !dropPaths.includes(p.path));
  const photoCount = keptPhotos.length + newPhotos.length;

  async function pickPhotos() {
    const r = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsMultipleSelection: true, selectionLimit: MAX_PHOTOS - photoCount, quality: 0.8 });
    if (r.canceled) return;
    setNewPhotos((l) => [...l, ...r.assets.map((a) => ({ uri: a.uri, type: 'photo' as const, mimeType: a.mimeType, fileName: a.fileName }))].slice(0, MAX_PHOTOS - keptPhotos.length));
  }

  async function save() {
    if (!child) return;
    if (!body.trim()) {
      setError('Write something first.');
      return;
    }
    if (isNew && openOn <= todayISO()) {
      setError('Pick an open date in the future.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      const saved = await saveLetter(child.id, letter, { title: title.trim(), body: body.trim(), openOn, audience }, newPhotos, dropPaths);
      let remind = true;
      try {
        remind = await scheduleLetterReminder(saved.id, child.name, saved.open_on);
      } catch {
        remind = false;
      }
      if (isNew) {
        Alert.alert(
          'Sealed 💌',
          `It opens on ${formatDate(saved.open_on)}.${remind ? ' This phone will remind you that morning.' : ' Turn on notifications for EverNest if you want a reminder.'}`,
        );
      }
      router.back();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Couldn’t save the letter. Please try again.');
      setBusy(false);
    }
  }

  function remove() {
    if (!letter) return;
    Alert.alert('Delete this letter?', 'It can’t be brought back.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            await deleteLetter(letter);
            await cancelLetterReminder(letter.id).catch(() => {});
            router.back();
          } catch (e) {
            setError(e instanceof Error ? e.message : 'Couldn’t delete it.');
          }
        },
      },
    ]);
  }

  const header = (
    <View style={s.top}>
      <Pressable accessibilityRole="button" accessibilityLabel="Back" onPress={() => router.back()} style={s.back}>
        <BackIcon />
      </Pressable>
      <Text accessibilityRole="header" style={s.h1} numberOfLines={1}>
        {isNew ? 'New letter' : mine ? (sealed ? 'Your sealed letter' : 'Your letter') : 'A letter'}
      </Text>
    </View>
  );

  if (loading) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.cream }}>
        <ActivityIndicator color={colors.sage} />
      </View>
    );
  }

  // Someone else's opened letter: read only.
  if (!mine || (!isNew && !letter)) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.cream }}>
        <ScrollView contentContainerStyle={{ padding: 18, paddingTop: insets.top + 8, paddingBottom: insets.bottom + 28, gap: 14 }}>
          {header}
          <ErrorText>{error}</ErrorText>
          {letter ? (
            <View style={s.paper}>
              <Text style={s.kicker}>To {child.name} · from {letter.author_name} · opened {formatDate(letter.open_on)}</Text>
              {letter.title ? <Text style={s.paperTitle}>{letter.title}</Text> : null}
              <Text style={s.paperBody}>{letter.body}</Text>
              {(letter.photo_urls ?? []).map((u, i) => (
                <Image key={u} source={{ uri: u }} style={[s.photo, { transform: [{ rotate: i % 2 ? '1.5deg' : '-1.5deg' }] }]} contentFit="cover" />
              ))}
              <Text style={s.small}>Written {formatDate(letter.created_at.slice(0, 10))}</Text>
            </View>
          ) : null}
        </ScrollView>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: colors.cream }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={{ padding: 18, paddingTop: insets.top + 8, paddingBottom: insets.bottom + 40, gap: 14 }} keyboardShouldPersistTaps="handled">
        {header}
        <Text style={s.small}>
          {sealed ? `Only you can read this until it opens. After that, ${audience === 'family' ? 'everyone in the nest' : 'the parents'} can read it too.` : `This letter opened on ${formatDate(openOn)}.`}
        </Text>
        <Field label="Title (optional)" value={title} onChangeText={setTitle} placeholder={`e.g. For your 18th birthday`} maxLength={120} />
        <Field label={`Dear ${child.name}…`} value={body} onChangeText={setBody} multiline placeholder="What do you want them to know?" maxLength={20000} style={{ minHeight: 200 }} />

        <View style={{ gap: 8 }}>
          <Label>Photos (optional)</Label>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
            {keptPhotos.map((p) => (
              <View key={p.path} style={s.thumb}>
                {p.url ? <Image source={{ uri: p.url }} style={StyleSheet.absoluteFill} contentFit="cover" /> : null}
                <Pressable accessibilityRole="button" accessibilityLabel="Remove photo" onPress={() => setDropPaths((l) => [...l, p.path])} hitSlop={8} style={s.x}>
                  <Text style={s.xText}>×</Text>
                </Pressable>
              </View>
            ))}
            {newPhotos.map((p, i) => (
              <View key={p.uri + i} style={s.thumb}>
                <Image source={{ uri: p.uri }} style={StyleSheet.absoluteFill} contentFit="cover" />
                <Pressable accessibilityRole="button" accessibilityLabel="Remove photo" onPress={() => setNewPhotos((l) => l.filter((_, j) => j !== i))} hitSlop={8} style={s.x}>
                  <Text style={s.xText}>×</Text>
                </Pressable>
              </View>
            ))}
            {photoCount < MAX_PHOTOS ? (
              <Pressable accessibilityRole="button" onPress={pickPhotos} style={s.addPhoto}>
                <Text style={s.addPhotoText}>+ Photo</Text>
              </Pressable>
            ) : null}
          </ScrollView>
        </View>

        {sealed || isNew ? (
          <View style={{ gap: 8 }}>
            <Label>When should it open?</Label>
            <View style={s.wrap}>
              {shortcuts.map((p) => (
                <Chip key={p.label} label={p.label} selected={openOn === p.date} onPress={() => setOpenOn(p.date)} />
              ))}
            </View>
            <DateField label="Open date" value={openOn} onChange={setOpenOn} minimumDate={fromISODate(tomorrow())} />
          </View>
        ) : null}

        <View style={{ gap: 8 }}>
          <Label>Once it opens, who can read it?</Label>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            {(
              [
                ['parents', 'Parents'],
                ['family', 'Whole family'],
              ] as const
            ).map(([k, label]) => (
              <Pressable
                key={k}
                accessibilityRole="radio"
                accessibilityState={{ checked: audience === k }}
                onPress={() => setAudience(k)}
                style={[s.choice, audience === k && { borderColor: colors.sage, backgroundColor: colors.sageSoft }]}
              >
                <Text style={s.choiceText}>{label}</Text>
              </Pressable>
            ))}
          </View>
        </View>

        <ErrorText>{error}</ErrorText>
        <PrimaryButton label={busy ? 'Saving…' : isNew ? 'Seal the letter' : 'Save changes'} onPress={save} busy={busy} disabled={!body.trim()} />
        {!isNew && letter ? <SecondaryButton label="Delete letter" color={colors.muted} onPress={remove} /> : null}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const useStyles = makeStyles((colors) => ({
  top: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  back: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.paperWarm, alignItems: 'center', justifyContent: 'center' },
  h1: { flex: 1, fontFamily: fonts.display, fontSize: 26, color: colors.ink },
  small: { fontFamily: fonts.body, fontSize: 13, color: colors.muted, lineHeight: 19 },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  thumb: { width: 76, height: 76, borderRadius: 16, overflow: 'hidden', backgroundColor: colors.sageSoft },
  x: { position: 'absolute', top: 4, right: 4, width: 24, height: 24, borderRadius: 12, backgroundColor: 'rgba(59,53,48,.7)', alignItems: 'center', justifyContent: 'center' },
  xText: { color: '#fff', fontSize: 16, lineHeight: 18, fontFamily: fonts.bodyBold },
  addPhoto: { width: 96, height: 76, borderRadius: 16, borderWidth: 2, borderStyle: 'dashed', borderColor: colors.sage, alignItems: 'center', justifyContent: 'center' },
  addPhotoText: { fontFamily: fonts.bodyBold, fontSize: 14, color: colors.sage },
  choice: { flex: 1, minHeight: 48, borderRadius: 24, borderWidth: 1.5, borderColor: colors.line, backgroundColor: colors.paper, alignItems: 'center', justifyContent: 'center' },
  choiceText: { fontFamily: fonts.bodySemi, fontSize: 14, color: colors.ink },
  paper: { padding: 20, gap: 12, borderRadius: 22, backgroundColor: colors.letter, borderWidth: 2, borderColor: colors.coral },
  kicker: { fontFamily: fonts.bodyBold, fontSize: 12, color: colors.muted },
  paperTitle: { fontFamily: fonts.display, fontSize: 24, color: colors.ink },
  paperBody: { fontFamily: fonts.body, fontSize: 17, lineHeight: 26, color: colors.ink },
  photo: { width: '100%', aspectRatio: 4 / 3, borderRadius: 14, borderWidth: 6, borderColor: '#fff' },
}));
