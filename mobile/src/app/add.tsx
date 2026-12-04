import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CameraIcon, PlayIcon } from '../components/Icons';
import { Chip, DateField, ErrorText, Field, Label, PrimaryButton } from '../components/ui';
import { useApp } from '../lib/AppContext';
import { CATEGORIES, createMilestone, type Audience, getMilestone, updateMilestone, type LocalMedia, type Milestone } from '../lib/data';
import { todayISO } from '../lib/dates';
import { categoryForTitle, PRESETS } from '../lib/suggestions';
import { colors, fonts, toneFor } from '../theme';

const MAX_BYTES = 50 * 1024 * 1024;
const PICKER_OPTIONS: ImagePicker.ImagePickerOptions = {
  mediaTypes: ['images', 'videos'],
  quality: 0.8,
  videoMaxDuration: 120,
  allowsEditing: false,
};

export default function AddMilestone() {
  const insets = useSafeAreaInsets();
  const { child } = useApp();
  const params = useLocalSearchParams<{ id?: string; title?: string; category?: string }>();
  const editingId = typeof params.id === 'string' ? params.id : undefined;

  const [existing, setExisting] = useState<Milestone | null>(null);
  const [loadingExisting, setLoadingExisting] = useState(!!editingId);
  const [title, setTitle] = useState(typeof params.title === 'string' ? params.title : '');
  const [category, setCategory] = useState<string>(typeof params.category === 'string' ? params.category : 'Firsts');
  const [date, setDate] = useState(todayISO());
  const [story, setStory] = useState('');
  const [audience, setAudience] = useState<Audience>('family');
  const [media, setMedia] = useState<(LocalMedia & { duration?: number | null }) | null>(null);
  const [removeExisting, setRemoveExisting] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!editingId) return;
    getMilestone(editingId)
      .then((m) => {
        if (!m) return;
        setExisting(m);
        setTitle(m.title);
        setCategory(m.category);
        setDate(m.happened_on);
        setStory(m.story);
        setAudience(m.audience ?? 'family');
      })
      .catch((e) => setError(e instanceof Error ? e.message : String(e)))
      .finally(() => setLoadingExisting(false));
  }, [editingId]);

  function applyAsset(result: ImagePicker.ImagePickerResult) {
    if (result.canceled || !result.assets?.length) return;
    const a = result.assets[0];
    if (a.fileSize && a.fileSize > MAX_BYTES) {
      setError('That video is over 50 MB. Try a shorter clip.');
      return;
    }
    setError('');
    setMedia({
      uri: a.uri,
      type: a.type === 'video' || a.type === 'pairedVideo' ? 'video' : 'photo',
      mimeType: a.mimeType,
      fileName: a.fileName,
      duration: a.duration,
    });
    setRemoveExisting(false);
  }

  async function fromCamera() {
    const perm = await ImagePicker.requestCameraPermissionsAsync();
    if (!perm.granted) {
      Alert.alert('Camera is off for EverNest', 'To take photos here, allow camera access for EverNest (or Expo Go) in your phone\'s Settings.');
      return;
    }
    applyAsset(await ImagePicker.launchCameraAsync(PICKER_OPTIONS));
  }

  async function fromLibrary() {
    applyAsset(await ImagePicker.launchImageLibraryAsync(PICKER_OPTIONS));
  }

  const hasExistingMedia = !!existing?.media_path && !removeExisting;

  function chooseMedia() {
    const buttons: Parameters<typeof Alert.alert>[2] = [
      { text: 'Take a photo or video', onPress: fromCamera },
      { text: 'Choose from my phone', onPress: fromLibrary },
    ];
    if (media || hasExistingMedia) {
      buttons.push({
        text: 'Remove',
        style: 'destructive',
        onPress: () => {
          setMedia(null);
          if (existing?.media_path) setRemoveExisting(true);
        },
      });
    }
    buttons.push({ text: 'Cancel', style: 'cancel' });
    Alert.alert('Add a photo or video', undefined, buttons);
  }

  function pickPreset(label: string) {
    setTitle(label);
    setCategory(categoryForTitle(label) ?? 'Firsts');
  }

  async function save() {
    if (!child) return;
    setBusy(true);
    setError('');
    const input = { title: title.trim(), category, happenedOn: date, story: story.trim(), audience };
    try {
      if (existing) await updateMilestone(existing, input, media, removeExisting);
      else await createMilestone(child.id, input, media);
      router.back();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not save. Please try again.');
      setBusy(false);
    }
  }

  if (!child) return null;
  if (loadingExisting) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.cream }}>
        <ActivityIndicator color={colors.sage} />
      </View>
    );
  }

  const previewUri = media?.type === 'photo' ? media.uri : !media && hasExistingMedia && existing?.media_type === 'photo' ? existing.media_url : null;
  const showsVideo = media ? media.type === 'video' : hasExistingMedia && existing?.media_type === 'video';
  const hasAny = !!media || hasExistingMedia;

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: colors.cream }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ padding: 20, paddingTop: Platform.OS === 'ios' ? 20 : insets.top + 16, paddingBottom: insets.bottom + 28 }}
      >
        <View style={s.head}>
          <Text accessibilityRole="header" style={s.h1}>{existing ? 'Edit milestone' : 'New milestone'}</Text>
          <Pressable accessibilityRole="button" onPress={() => router.back()} style={s.cancel} disabled={busy}>
            <Text style={s.cancelText}>Cancel</Text>
          </Pressable>
        </View>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel={hasAny ? 'Change or remove the photo or video' : 'Add a photo or video'}
          onPress={chooseMedia}
          disabled={busy}
          style={[s.media, hasAny && { borderStyle: 'solid', borderColor: colors.sage, backgroundColor: toneFor(existing?.id ?? 'new') }]}
        >
          {previewUri ? (
            <Image source={{ uri: previewUri }} style={StyleSheet.absoluteFill} contentFit="cover" />
          ) : showsVideo ? (
            <View style={s.play}>
              <PlayIcon size={26} />
            </View>
          ) : (
            <>
              <CameraIcon />
              <Text style={s.mediaLabel}>Add a photo or video</Text>
              <Text style={s.mediaSub}>From your phone or take one now</Text>
            </>
          )}
          {hasAny && (
            <View style={s.changePill}>
              <Text style={s.changeText}>{showsVideo ? `Video${media?.duration ? ` · ${Math.round(media.duration / 1000)}s` : ''} · Change` : 'Change'}</Text>
            </View>
          )}
        </Pressable>

        <Label style={{ marginTop: 20, marginBottom: 8 }}>What happened?</Label>
        <View style={s.wrap}>
          {PRESETS.map((p) => (
            <Chip key={p} label={p} selected={title === p} onPress={() => pickPreset(p)} />
          ))}
        </View>

        <View style={{ gap: 14, marginTop: 16 }}>
          <Field label="Title" value={title} onChangeText={setTitle} placeholder="e.g. First steps" maxLength={120} />
          <View style={{ gap: 8 }}>
            <Label>Kind of milestone</Label>
            <View style={s.wrap}>
              {CATEGORIES.map((c) => (
                <Chip key={c} label={c} selected={category === c} onPress={() => setCategory(c)} />
              ))}
            </View>
          </View>
          <DateField label="When did it happen?" value={date} onChange={setDate} maximumDate={new Date()} />
          <Field
            label="The story behind it"
            value={story}
            onChangeText={setStory}
            multiline
            placeholder="Where were you? Who was there? What do you want to remember?"
          />
          <View style={{ gap: 8 }}>
            <Label>Who can see it</Label>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              {(
                [
                  ['family', 'Whole family'],
                  ['parents', 'Just parents'],
                ] as [Audience, string][]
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
        </View>

        <ErrorText>{error ? `\n${error}` : ''}</ErrorText>
        <PrimaryButton
          label={busy ? 'Saving…' : existing ? 'Save changes' : `Save to ${child.name}'s timeline`}
          onPress={save}
          disabled={!title.trim()}
          busy={busy}
          style={{ marginTop: 22 }}
        />
        {busy && media && <Text style={[s.mediaSub, { textAlign: 'center', marginTop: 10 }]}>Uploading your {media.type}. Keep the app open.</Text>}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const s = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  h1: { fontFamily: fonts.display, fontSize: 24, color: colors.ink },
  cancel: { height: 44, paddingHorizontal: 12, justifyContent: 'center' },
  cancelText: { fontFamily: fonts.bodySemi, fontSize: 15, color: colors.muted },
  media: {
    marginTop: 16,
    height: 190,
    borderRadius: 18,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: colors.dashed,
    backgroundColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    overflow: 'hidden',
  },
  mediaLabel: { fontFamily: fonts.bodyBold, fontSize: 15, color: colors.ink },
  mediaSub: { fontFamily: fonts.body, fontSize: 12, color: colors.muted },
  play: { width: 56, height: 56, borderRadius: 28, backgroundColor: 'rgba(43,38,34,.55)', alignItems: 'center', justifyContent: 'center', paddingLeft: 3 },
  changePill: { position: 'absolute', bottom: 10, right: 10, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 14, backgroundColor: 'rgba(255,255,255,.92)' },
  changeText: { fontFamily: fonts.bodyBold, fontSize: 13, color: colors.ink },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  choice: { flex: 1, minHeight: 48, borderRadius: 12, borderWidth: 1.5, borderColor: colors.line, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center' },
  choiceText: { fontFamily: fonts.bodySemi, fontSize: 14, color: colors.ink },
});
