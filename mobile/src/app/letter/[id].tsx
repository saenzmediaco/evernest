import { useSwipeDown } from '../../lib/useSwipeDown';
import { Image } from 'expo-image';
import { success } from '../../lib/haptics';
import * as ImagePicker from 'expo-image-picker';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Animated, KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { Dialog } from '../../lib/dialog';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BackIcon } from '../../components/Icons';
import { Chip, DateField, ErrorText, Field, Label, PrimaryButton, SecondaryButton } from '../../components/ui';
import { useApp } from '../../lib/AppContext';
import { deleteLetter, getLetter, isPlusError, type Letter, type LocalMedia, saveLetter } from '../../lib/data';
import { usePlan } from '../../lib/PlanContext';
import { formatDate, fromISODate, toISODate, todayISO } from '../../lib/dates';
import { cancelLetterReminder, scheduleLetterReminder } from '../../lib/reminders';
import { deleteLetterDraft, getLetterDraft, newDraftId, saveLetterDraft } from '../../lib/drafts';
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
  const plan = usePlan();
  const { id, draft } = useLocalSearchParams<{ id: string; draft?: string }>();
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
  const [editing, setEditing] = useState(isNew);
  const [viewAt, setViewAt] = useState<number | null>(null);
  const [draftId] = useState(() => (typeof draft === 'string' && draft ? draft : newDraftId()));
  const [fromDraft, setFromDraft] = useState(false);

  // Reopen a saved draft.
  useEffect(() => {
    if (!isNew || typeof draft !== 'string' || !draft) return;
    getLetterDraft(draft).then((d) => {
      if (!d) return;
      setTitle(d.title);
      setBody(d.body);
      setOpenOn(d.openOn);
      setAudience(d.audience);
      setNewPhotos(d.photos.map((uri) => ({ uri, type: 'photo' as const })));
      setFromDraft(true);
    });
  }, [isNew, draft]);

  function load() {
    if (isNew || !id) return;
    return getLetter(id)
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
  }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => void load(), [id, isNew]);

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
      success();
      let remind = true;
      try {
        remind = await scheduleLetterReminder(saved.id, child.name, saved.open_on);
      } catch {
        remind = false;
      }
      if (isNew) {
        Dialog.alert(
          'Sealed',
          `It opens on ${formatDate(saved.open_on)}.${remind ? ' This phone will remind you that morning.' : ' Turn on notifications for EverNest if you want a reminder.'}`,
        );
      }
      if (isNew) {
        await deleteLetterDraft(draftId).catch(() => {});
        router.back();
        return;
      }
      // Back to the finished letter, with the saved changes.
      setNewPhotos([]);
      setDropPaths([]);
      await load();
      setEditing(false);
      setBusy(false);
    } catch (e) {
      if (isPlusError(e) && isNew) {
        // Over the free letter limit: keep it as a draft, then show what Plus adds.
        await saveLetterDraft({ id: draftId, childId: child.id, title: title.trim(), body, openOn, audience, photos: newPhotos.map((p) => p.uri) }).catch(() => {});
        setBusy(false);
        router.back();
        plan.handleError(e);
        return;
      }
      setError(e instanceof Error ? e.message : 'Couldn’t save the letter. Please try again.');
      setBusy(false);
    }
  }

  async function saveDraft() {
    if (!child) return;
    try {
      await saveLetterDraft({ id: draftId, childId: child.id, title: title.trim(), body, openOn, audience, photos: newPhotos.map((p) => p.uri) });
      router.back();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Couldn’t save the draft.');
    }
  }

  function goBack() {
    if (!isNew || (!body.trim() && !title.trim() && newPhotos.length === 0)) {
      router.back();
      return;
    }
    Dialog.alert('Save as a draft?', 'You can finish it later. Drafts stay on this phone until you seal them.', [
      { text: 'Save draft', onPress: saveDraft },
      {
        text: fromDraft ? 'Don’t save changes' : 'Discard',
        style: 'destructive',
        onPress: () => router.back(),
      },
      { text: 'Keep writing', style: 'cancel' },
    ]);
  }

  function discardDraft() {
    Dialog.alert('Delete this draft?', 'It can’t be brought back.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          await deleteLetterDraft(draftId).catch(() => {});
          router.back();
        },
      },
    ]);
  }

  function remove() {
    if (!letter) return;
    Dialog.alert('Delete this letter?', 'It can’t be brought back.', [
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
      <Pressable accessibilityRole="button" accessibilityLabel="Back" onPress={goBack} style={s.back}>
        <BackIcon />
      </Pressable>
      <Text accessibilityRole="header" style={s.h1} numberOfLines={1}>
        {isNew ? (fromDraft ? 'Draft letter' : 'New letter') : editing ? 'Edit letter' : mine ? (sealed ? 'Your sealed letter' : 'Your letter') : 'A letter'}
      </Text>
      {!isNew && mine && letter ? (
        editing ? (
          <Pressable
            accessibilityRole="button"
            onPress={() => {
              setTitle(letter.title);
              setBody(letter.body);
              setOpenOn(letter.open_on);
              setAudience(letter.audience);
              setNewPhotos([]);
              setDropPaths([]);
              setError('');
              setEditing(false);
            }}
            style={s.pill}
          >
            <Text style={s.pillText}>Cancel</Text>
          </Pressable>
        ) : (
          <Pressable accessibilityRole="button" accessibilityLabel="Edit letter" onPress={() => setEditing(true)} style={[s.pill, s.pillDark]}>
            <Text style={[s.pillText, { color: '#FFFFFF' }]}>Edit</Text>
          </Pressable>
        )
      ) : null}
    </View>
  );

  const photos = letter?.photo_urls ?? [];

  if (loading) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.cream }}>
        <ActivityIndicator color={colors.sage} />
      </View>
    );
  }

  // The finished letter: read only. Parents who wrote it can tap Edit.
  if (!mine || (!isNew && !letter) || !editing) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.cream }}>
        <ScrollView contentContainerStyle={{ padding: 18, paddingTop: insets.top + 8, paddingBottom: insets.bottom + 28, gap: 14 }}>
          {header}
          <ErrorText>{error}</ErrorText>
          {letter ? (
            <View style={s.paper}>
              <Text style={s.kicker}>
                To {child.name} · from {mine ? 'you' : letter.author_name} · {letter.open_on > todayISO() ? `sealed until ${formatDate(letter.open_on)}` : `opened ${formatDate(letter.open_on)}`}
              </Text>
              {letter.title ? <Text style={s.paperTitle}>{letter.title}</Text> : null}
              <Text style={s.paperBody}>{letter.body}</Text>
              {photos.map((u, i) => (
                <Pressable key={u} accessibilityRole="imagebutton" accessibilityLabel={`Photo ${i + 1} of ${photos.length}. Tap to see it full size.`} onPress={() => setViewAt(i)}>
                  <Image source={{ uri: u }} style={[s.photo, { transform: [{ rotate: i % 2 ? '1.5deg' : '-1.5deg' }] }]} contentFit="cover" />
                </Pressable>
              ))}
              <Text style={s.small}>Written {formatDate(letter.created_at.slice(0, 10))}</Text>
            </View>
          ) : null}
          {mine && letter ? (
            <Text style={[s.small, { textAlign: 'center' }]}>
              {letter.open_on > todayISO()
                ? `Only you can read this until ${formatDate(letter.open_on)}. Then ${letter.audience === 'family' ? 'everyone in the nest' : 'the parents'} can read it too.`
                : `${letter.audience === 'family' ? 'Everyone in the nest' : 'The parents'} can read this letter.`}
            </Text>
          ) : null}
        </ScrollView>
        <PhotoViewer urls={photos} index={viewAt} onClose={() => setViewAt(null)} />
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
        {isNew ? <SecondaryButton label="Save as draft" onPress={() => (body.trim() || title.trim() ? saveDraft() : setError('Write something first.'))} /> : null}
        {isNew && fromDraft ? <SecondaryButton label="Delete draft" color={colors.muted} onPress={discardDraft} /> : null}
        {!isNew && letter ? <SecondaryButton label="Delete letter" color={colors.muted} onPress={remove} /> : null}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

/** Full-screen photos, swipe left and right, tap Done to close. */
function PhotoViewer({ urls, index, onClose }: { urls: string[]; index: number | null; onClose: () => void }) {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const [swiped, setSwiped] = useState<number | null>(null);
  const at = swiped ?? index ?? 0;
  const close = () => {
    setSwiped(null);
    onClose();
  };
  // Pull down to close; while zoomed in, the photo pans instead.
  const zoomed = useRef(false);
  const swipe = useSwipeDown(close, () => !zoomed.current);
  return (
    <Modal visible={index !== null} animationType="fade" transparent onRequestClose={close} supportedOrientations={['portrait', 'landscape']}>
      <Animated.View {...swipe.panHandlers} style={[{ flex: 1, backgroundColor: '#000' }, swipe.style]}>
        <ScrollView
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
          contentOffset={{ x: (index ?? 0) * width, y: 0 }}
          onMomentumScrollEnd={(e) => setSwiped(Math.round(e.nativeEvent.contentOffset.x / width))}
        >
          {urls.map((u) => (
            <ScrollView
              key={u}
              style={{ width, height }}
              maximumZoomScale={4}
              minimumZoomScale={1}
              centerContent
              showsVerticalScrollIndicator={false}
              showsHorizontalScrollIndicator={false}
              scrollEventThrottle={32}
              onScroll={(e) => {
                zoomed.current = (e.nativeEvent.zoomScale ?? 1) > 1.01;
              }}
            >
              <Image source={{ uri: u }} style={{ width, height }} contentFit="contain" />
            </ScrollView>
          ))}
        </ScrollView>
        <View style={{ position: 'absolute', top: insets.top + 8, left: 16, right: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <Text style={{ color: '#FFFFFF', ...fonts.bodySemi, fontSize: 15 }}>{urls.length > 1 ? `${at + 1} of ${urls.length}` : ''}</Text>
          <Pressable accessibilityRole="button" onPress={close} hitSlop={10} style={{ paddingHorizontal: 16, height: 36, borderRadius: 18, backgroundColor: 'rgba(255,255,255,0.2)', alignItems: 'center', justifyContent: 'center' }}>
            <Text style={{ color: '#FFFFFF', ...fonts.bodyBold, fontSize: 15 }}>Done</Text>
          </Pressable>
        </View>
      </Animated.View>
    </Modal>
  );
}

const useStyles = makeStyles((colors) => ({
  pill: { paddingHorizontal: 16, height: 38, borderRadius: 19, backgroundColor: colors.paperWarm, alignItems: 'center', justifyContent: 'center' },
  pillDark: { backgroundColor: colors.ink },
  pillText: { ...fonts.bodyBold, fontSize: 15, color: colors.ink },
  top: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  back: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.paperWarm, alignItems: 'center', justifyContent: 'center' },
  h1: { flex: 1, ...fonts.display, fontSize: 26, color: colors.ink },
  small: { ...fonts.body, fontSize: 13, color: colors.muted, lineHeight: 19 },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  thumb: { width: 76, height: 76, borderRadius: 16, overflow: 'hidden', backgroundColor: colors.sageSoft },
  x: { position: 'absolute', top: 4, right: 4, width: 24, height: 24, borderRadius: 12, backgroundColor: 'rgba(59,53,48,.7)', alignItems: 'center', justifyContent: 'center' },
  xText: { color: '#fff', fontSize: 16, lineHeight: 18, ...fonts.bodyBold },
  addPhoto: { width: 96, height: 76, borderRadius: 16, borderWidth: 2, borderStyle: 'dashed', borderColor: colors.sage, alignItems: 'center', justifyContent: 'center' },
  addPhotoText: { ...fonts.bodyBold, fontSize: 14, color: colors.sageDark },
  choice: { flex: 1, minHeight: 48, borderRadius: 24, borderWidth: 1.5, borderColor: colors.line, backgroundColor: colors.paper, alignItems: 'center', justifyContent: 'center' },
  choiceText: { ...fonts.bodySemi, fontSize: 14, color: colors.ink },
  paper: { padding: 20, gap: 12, borderRadius: 22, backgroundColor: colors.letter, borderWidth: 2, borderColor: colors.coral },
  kicker: { ...fonts.bodyBold, fontSize: 12, color: colors.muted },
  paperTitle: { ...fonts.display, fontSize: 24, color: colors.ink },
  paperBody: { ...fonts.body, fontSize: 17, lineHeight: 26, color: colors.ink },
  photo: { width: '100%', aspectRatio: 4 / 3, borderRadius: 14, borderWidth: 6, borderColor: '#fff' },
}));
