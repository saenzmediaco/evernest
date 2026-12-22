import { Image } from 'expo-image';
import { success } from '../lib/haptics';
import * as ImagePicker from 'expo-image-picker';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { VoiceRecorder } from '../components/Voice';
import { ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { Dialog } from '../lib/dialog';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CameraIcon, PenIcon, PlayIcon } from '../components/Icons';
import { VideoStillImage } from '../components/VideoFrame';
import { Chip, DateField, ErrorText, Field, Label, PrimaryButton, SecondaryButton } from '../components/ui';
import { deleteMomentDraft, getMomentDraft, newDraftId, saveMomentDraft } from '../lib/drafts';
import { useApp } from '../lib/AppContext';
import { usePlan } from '../lib/PlanContext';
import {
  addExtraMedia,
  addPerson,
  CATEGORIES,
  createMilestone,
  type LocalVoice,
  type VoiceChange,
  draftStory,
  isPlusError,
  type Audience,
  type ExtraMedia,
  getMilestone,
  listExtraMedia,
  listMembers,
  listViewers,
  type Member,
  listPeople,
  type LocalMedia,
  type Milestone,
  peopleInMoment,
  type Person,
  removeExtraMedia,
  setPeopleInMoment,
  setViewers,
  updateMilestone,
  viewersReady,
} from '../lib/data';
import { todayISO } from '../lib/dates';
import { categoryForTitle, PRESETS } from '../lib/suggestions';
import { fonts } from '../theme';
import { makeStyles, useTheme } from '../lib/ThemeContext';

const MAX_BYTES = 50 * 1024 * 1024;
const PICKER_OPTIONS: ImagePicker.ImagePickerOptions = {
  mediaTypes: ['images', 'videos'],
  quality: 0.8,
  videoMaxDuration: 120,
  allowsEditing: false,
};

export default function AddMilestone() {
  const s = useStyles();
  const { colors, toneFor } = useTheme();
  const insets = useSafeAreaInsets();
  const { child } = useApp();
  const params = useLocalSearchParams<{ id?: string; title?: string; category?: string; draft?: string }>();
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
  const plan = usePlan();
  const [voice, setVoice] = useState<LocalVoice | null>(null);
  const [removeVoice, setRemoveVoice] = useState(false);
  const [place, setPlace] = useState('');
  const [extras, setExtras] = useState<LocalMedia[]>([]);
  const [savedExtras, setSavedExtras] = useState<ExtraMedia[]>([]);
  const [dropExtras, setDropExtras] = useState<string[]>([]);
  const [people, setPeople] = useState<Person[]>([]);
  const [picked, setPicked] = useState<string[]>([]);
  const [newPerson, setNewPerson] = useState('');
  const [stepTwoReady, setStepTwoReady] = useState(true);
  const [family, setFamily] = useState<Member[]>([]);
  const [chosenReady, setChosenReady] = useState(false);
  const [viewers, setViewerIds] = useState<string[]>([]);
  const [drafting, setDrafting] = useState(false);
  const [beforeDraft, setBeforeDraft] = useState<string | null>(null);
  const [progress, setProgress] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [draftId] = useState(() => (typeof params.draft === 'string' && params.draft ? params.draft : newDraftId()));
  const [fromDraft, setFromDraft] = useState(false);

  // Reopen a saved draft of a new moment.
  useEffect(() => {
    if (editingId || typeof params.draft !== 'string' || !params.draft) return;
    getMomentDraft(params.draft).then((d) => {
      if (!d) return;
      setTitle(d.title);
      setCategory(d.category);
      setDate(d.date);
      setStory(d.story);
      setAudience(d.audience as Audience);
      setPlace(d.place);
      setMedia(d.media);
      setExtras(d.extras);
      setVoice(d.voice);
      setPicked(d.people);
      setViewerIds(d.viewers);
      setFromDraft(true);
    });
  }, [editingId, params.draft]);

  // People in this nest, for tagging. If the step 2 database update hasn't run yet, the extras stay hidden.
  useEffect(() => {
    if (!child) return;
    listPeople(child.id)
      .then(setPeople)
      .catch(() => setStepTwoReady(false));
  }, [child]);

  useEffect(() => {
    if (!editingId) return;
    Promise.all([listExtraMedia(editingId), peopleInMoment(editingId)])
      .then(([x, ppl]) => {
        setSavedExtras(x);
        setPicked(ppl.map((p) => p.id));
      })
      .catch(() => setStepTwoReady(false));
  }, [editingId]);

  // Family members who can be picked for "Chosen people" (needs the step 4 database update).
  useEffect(() => {
    if (!child) return;
    viewersReady().then((ok) => {
      setChosenReady(ok);
      if (!ok) return;
      listMembers(child.id)
        .then((list) => setFamily(list.filter((x) => x.role === 'family')))
        .catch(() => setFamily([]));
      if (editingId) listViewers(editingId).then(setViewerIds).catch(() => {});
    });
  }, [child, editingId]);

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
        setPlace(m.place ?? '');
      })
      .catch((e) => setError(e instanceof Error ? e.message : String(e)))
      .finally(() => setLoadingExisting(false));
  }, [editingId]);

  const hasExistingMedia = !!existing?.media_path && !removeExisting;

  /** Free plan: checks new videos against the video limits before anything is added. */
  function videosAllowed(list: { type?: string | null; duration?: number | null }[]): boolean {
    const added = list.filter((a) => a.type === 'video' || a.type === 'pairedVideo');
    if (!added.length) return true;
    const longest = Math.max(...added.map((a) => (a.duration ?? 0) / 1000));
    if (!plan.allow('video_long', { videoSeconds: longest })) return false;
    const pending = (media?.type === 'video' ? 1 : 0) + extras.filter((x) => x.type === 'video').length;
    return plan.allow('video', { adding: pending + added.length });
  }

  function applyAsset(result: ImagePicker.ImagePickerResult) {
    if (result.canceled || !result.assets?.length) return;
    const a = result.assets[0];
    if (!videosAllowed([a])) return;
    if (a.fileSize && a.fileSize > MAX_BYTES) {
      setError('That video is over 50 MB. Try a shorter clip.');
      return;
    }
    setError('');
    const picked = {
      uri: a.uri,
      type: (a.type === 'video' || a.type === 'pairedVideo' ? 'video' : 'photo') as LocalMedia['type'],
      mimeType: a.mimeType,
      fileName: a.fileName,
      duration: a.duration,
    };
    // The first photo is the cover; later ones are added after it.
    if ((media || hasExistingMedia) && stepTwoReady) {
      setExtras((list) => [...list, picked]);
      return;
    }
    setMedia(picked);
    setRemoveExisting(false);
  }

  async function fromCamera() {
    const perm = await ImagePicker.requestCameraPermissionsAsync();
    if (!perm.granted) {
      Dialog.alert('Camera is off for EverNest', 'To take photos here, allow camera access for EverNest (or Expo Go) in your phone\'s Settings.');
      return;
    }
    applyAsset(await ImagePicker.launchCameraAsync(PICKER_OPTIONS));
  }

  async function fromLibrary() {
    applyAsset(await ImagePicker.launchImageLibraryAsync(PICKER_OPTIONS));
  }

  function chooseMedia() {
    Dialog.alert('Add photos or videos', undefined, [
      { text: 'Take a photo or video', onPress: fromCamera },
      { text: 'Choose from my phone', onPress: stepTwoReady ? addMorePhotos : fromLibrary },
      { text: 'Cancel', style: 'cancel' },
    ]);
  }

  function removeCover() {
    setMedia(null);
    if (existing?.media_path) setRemoveExisting(true);
  }

  async function addMorePhotos() {
    const result = await ImagePicker.launchImageLibraryAsync({ ...PICKER_OPTIONS, allowsMultipleSelection: true, selectionLimit: 30 });
    if (result.canceled || !result.assets?.length) return;
    if (!videosAllowed(result.assets)) return;
    const tooBig = result.assets.filter((a) => a.fileSize && a.fileSize > MAX_BYTES).length;
    const ok = result.assets
      .filter((a) => !(a.fileSize && a.fileSize > MAX_BYTES))
      .map((a) => ({
        uri: a.uri,
        type: (a.type === 'video' || a.type === 'pairedVideo' ? 'video' : 'photo') as LocalMedia['type'],
        mimeType: a.mimeType,
        fileName: a.fileName,
      }));
    // With no cover yet, the first pick becomes the cover.
    if (!media && !hasExistingMedia && ok.length) {
      setMedia(ok[0]);
      setRemoveExisting(false);
      ok.shift();
    }
    setExtras((list) => [...list, ...ok]);
    setError(tooBig ? `${tooBig} ${tooBig === 1 ? 'file was' : 'files were'} over 50 MB and left out.` : '');
  }

  function togglePerson(id: string) {
    setPicked((list) => (list.includes(id) ? list.filter((x) => x !== id) : [...list, id]));
  }

  async function addNewPerson() {
    if (!child || !newPerson.trim()) return;
    try {
      const p = await addPerson(child.id, newPerson);
      setPeople((list) => (list.some((x) => x.id === p.id) ? list : [...list, p].sort((a, b) => a.name.localeCompare(b.name))));
      setPicked((list) => (list.includes(p.id) ? list : [...list, p.id]));
      setNewPerson('');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not add that person.');
    }
  }

  function pickPreset(label: string) {
    setTitle(label);
    setCategory(categoryForTitle(label) ?? 'Firsts');
  }

  async function helpWrite() {
    if (!child || drafting) return;
    if (!plan.allow('story')) return;
    setDrafting(true);
    setError('');
    try {
      const names = people.filter((p) => picked.includes(p.id)).map((p) => p.name);
      const draft = await draftStory(child.id, { title: title.trim(), category, happenedOn: date, place: place.trim(), people: names, notes: story.trim() });
      setBeforeDraft(story);
      setStory(draft);
      plan.refresh();
    } catch (e) {
      if (plan.handleError(e)) return;
      setError(e instanceof Error ? e.message : 'Couldn’t write a draft. Please try again.');
    } finally {
      setDrafting(false);
    }
  }

  async function save() {
    if (!child) return;
    if (audience === 'some' && viewers.length === 0) {
      setError('Pick at least one person to share with, or choose Just parents.');
      return;
    }
    setBusy(true);
    setError('');
    const input = { title: title.trim(), category, happenedOn: date, story: story.trim(), audience, place: place.trim() };
    try {
      setProgress(media ? `Uploading your ${media.type}…` : 'Saving…');
      const voiceChange: VoiceChange = voice ? { kind: 'new', voice } : removeVoice ? { kind: 'remove' } : { kind: 'keep' };
      const saved = existing
        ? await updateMilestone(existing, input, media, removeExisting, voiceChange)
        : await createMilestone(child.id, input, media, voice);
      if (stepTwoReady) {
        try {
          for (const id of dropExtras) {
            const item = savedExtras.find((x) => x.id === id);
            if (item) await removeExtraMedia(item);
          }
          if (extras.length) {
            setProgress(`Uploading ${extras.length} more ${extras.length === 1 ? 'photo' : 'photos'}…`);
            await addExtraMedia(saved, extras, savedExtras.length);
          }
          await setPeopleInMoment(saved.id, picked);
          if (chosenReady && (audience === 'some' || viewers.length)) await setViewers(saved.id, audience === 'some' ? viewers : []);
        } catch (e) {
          // The moment itself is saved; don't let a retry make a second copy.
          Dialog.alert('Saved, with one problem', `${e instanceof Error ? e.message : 'Some photos or people did not save.'} You can add them again with Edit.`);
        }
      }
      if (!existing) await deleteMomentDraft(draftId).catch(() => {});
      plan.refresh();
      success();
      router.back();
    } catch (e) {
      if (isPlusError(e)) {
        // Over a free limit: keep the moment safe as a draft first, then show what Plus adds.
        if (!existing && child) {
          await saveMomentDraft({ id: draftId, childId: child.id, title: title.trim(), category, date, story, audience, place: place.trim(), media, extras, voice, people: picked, viewers }).catch(() => {});
          router.back();
        }
        setBusy(false);
        setProgress('');
        plan.handleError(e);
        return;
      }
      setError(e instanceof Error ? e.message : 'Could not save. Please try again.');
      setBusy(false);
      setProgress('');
    }
  }

  async function saveDraft() {
    if (!child) return;
    try {
      await saveMomentDraft({ id: draftId, childId: child.id, title: title.trim(), category, date, story, audience, place: place.trim(), media, extras, voice, people: picked, viewers });
      router.back();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Couldn’t save the draft.');
    }
  }

  function cancel() {
    const started = !!(title.trim() || story.trim() || media || extras.length || voice || place.trim());
    if (existing || !started) {
      router.back();
      return;
    }
    Dialog.alert('Save as a draft?', 'You can finish this moment later. Drafts stay on this phone until you save them.', [
      { text: 'Save draft', onPress: saveDraft },
      { text: fromDraft ? 'Don’t save changes' : 'Discard', style: 'destructive', onPress: () => router.back() },
      { text: 'Keep editing', style: 'cancel' },
    ]);
  }

  function discardDraft() {
    Dialog.alert('Delete this draft?', 'It can’t be brought back.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          await deleteMomentDraft(draftId).catch(() => {});
          router.back();
        },
      },
    ]);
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
          <Text accessibilityRole="header" style={s.h1}>{existing ? 'Edit milestone' : fromDraft ? 'Draft moment' : 'New milestone'}</Text>
          <Pressable accessibilityRole="button" onPress={cancel} style={s.cancel} disabled={busy}>
            <Text style={s.cancelText}>Cancel</Text>
          </Pressable>
        </View>

        {/* Chosen photos and videos: the first is the cover */}
        {hasAny ? (
          <View style={[s.media, { backgroundColor: toneFor(existing?.id ?? 'new') }]}>
            {previewUri ? (
              <Image source={{ uri: previewUri }} style={StyleSheet.absoluteFill} contentFit="cover" />
            ) : showsVideo ? (
              <>
                <VideoStillImage videoKey={media ? media.uri : existing?.media_path} uri={media ? media.uri : existing?.media_url} />
                <View style={s.play}>
                  <PlayIcon size={26} />
                </View>
              </>
            ) : null}
            <View style={s.changePill}>
              <Text style={s.changeText}>{showsVideo ? `Cover video${media?.duration ? ` · ${Math.round(media.duration / 1000)}s` : ''}` : 'Cover photo'}</Text>
            </View>
            <Pressable accessibilityRole="button" accessibilityLabel="Remove the cover photo or video" onPress={removeCover} disabled={busy} hitSlop={8} style={s.coverX}>
              <Text style={s.thumbXText}>×</Text>
            </Pressable>
          </View>
        ) : null}

        {stepTwoReady && (savedExtras.some((x) => !dropExtras.includes(x.id)) || extras.length > 0) ? (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.extras}>
            {savedExtras
              .filter((x) => !dropExtras.includes(x.id))
              .map((x) => (
                <Thumb key={x.id} uri={x.media_url ?? null} videoKey={x.media_path} video={x.media_type === 'video'} onRemove={() => setDropExtras((l) => [...l, x.id])} disabled={busy} />
              ))}
            {extras.map((x, i) => (
              <Thumb key={x.uri + i} uri={x.uri} videoKey={x.uri} video={x.type === 'video'} onRemove={() => setExtras((l) => l.filter((_, j) => j !== i))} disabled={busy} />
            ))}
          </ScrollView>
        ) : null}

        {/* One button for photos and videos, matching the voice note button */}
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={hasAny ? 'Add more photos or videos' : 'Add photos or videos'}
          onPress={chooseMedia}
          disabled={busy}
          style={({ pressed }) => [s.addRow, { marginTop: hasAny ? 12 : 16 }, pressed && { opacity: 0.8 }]}
        >
          <View style={s.addCircle}>
            <CameraIcon size={22} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={s.addTitle}>{hasAny ? 'Add more photos or videos' : 'Add photos or videos'}</Text>
            <Text style={s.addHint}>Take one now or choose from your phone</Text>
          </View>
        </Pressable>

        <View style={{ marginTop: 12 }}>
          <VoiceRecorder
            value={voice}
            onChange={setVoice}
            existingUrl={removeVoice ? null : existing?.voice_url}
            existingSeconds={existing?.voice_seconds}
            onRemoveExisting={() => setRemoveVoice(true)}
            canStart={() => plan.allow('voice')}
            plusTag={plan.active && !plan.plus}
          />
        </View>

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
          {stepTwoReady && (
            <>
              <Field label="Where (optional)" value={place} onChangeText={setPlace} placeholder="e.g. Grandma’s house, Austin" maxLength={80} />
              <View style={{ gap: 8 }}>
                <Label>Who was there (optional)</Label>
                <View style={s.wrap}>
                  {people.map((p) => (
                    <Chip key={p.id} label={p.name} selected={picked.includes(p.id)} onPress={() => togglePerson(p.id)} />
                  ))}
                </View>
                <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
                  <TextInput
                    accessibilityLabel="Add a person"
                    value={newPerson}
                    onChangeText={setNewPerson}
                    onSubmitEditing={addNewPerson}
                    returnKeyType="done"
                    placeholder="Add someone, e.g. Grandma"
                    placeholderTextColor={colors.muted}
                    maxLength={60}
                    style={s.personInput}
                  />
                  <Pressable accessibilityRole="button" onPress={addNewPerson} disabled={!newPerson.trim()} style={[s.personAdd, !newPerson.trim() && { opacity: 0.5 }]}>
                    <Text style={s.personAddText}>Add</Text>
                  </Pressable>
                </View>
              </View>
            </>
          )}
          <Field
            label="The story behind it"
            value={story}
            onChangeText={setStory}
            multiline
            placeholder="Where were you? Who was there? What do you want to remember?"
          />
          <View style={s.helpRow}>
            <Pressable
              accessibilityRole="button"
              accessibilityHint="Turns your notes into a short story. It only uses what you wrote."
              onPress={helpWrite}
              disabled={drafting || busy || story.trim().length < 3}
              style={[s.helpBtn, (drafting || story.trim().length < 3) && { opacity: 0.5 }]}
            >
              {drafting ? <ActivityIndicator size="small" color={colors.sage} /> : <PenIcon size={16} color={colors.sageDark} />}
              <Text style={s.helpText}>{drafting ? 'Writing…' : 'Help me write it'}</Text>
            </Pressable>
            {beforeDraft !== null && !drafting ? (
              <Pressable
                accessibilityRole="button"
                onPress={() => {
                  setStory(beforeDraft);
                  setBeforeDraft(null);
                }}
                style={s.undoBtn}
              >
                <Text style={s.undoText}>Undo</Text>
              </Pressable>
            ) : null}
          </View>
          <Text style={s.mediaSub}>
            {story.trim().length < 3 ? 'Jot a few words first (e.g. “park, Dad, laughed at ducks”), then tap Help me write it.' : 'It only uses your words and the details above, and you can edit the result.'}
          </Text>
          <View style={{ gap: 8 }}>
            <Label>Who can see it</Label>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              {(
                [
                  ['family', 'Whole family'],
                  ['parents', 'Just parents'],
                  ...(chosenReady ? [['some', 'Chosen people']] : []),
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
            {audience === 'some' && (
              <View style={{ gap: 8 }}>
                <Text style={s.mediaSub}>Parents always see it. Pick who else can:</Text>
                {family.length ? (
                  <View style={s.wrap}>
                    {family.map((f) => (
                      <Chip
                        key={f.user_id}
                        label={f.name}
                        selected={viewers.includes(f.user_id)}
                        onPress={() => setViewerIds((l) => (l.includes(f.user_id) ? l.filter((x) => x !== f.user_id) : [...l, f.user_id]))}
                      />
                    ))}
                  </View>
                ) : (
                  <Text style={s.mediaSub}>No family members have joined yet. Invite them from the Family tab first.</Text>
                )}
              </View>
            )}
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
        {!existing && !busy ? (
          <SecondaryButton label="Save as draft" onPress={() => (title.trim() || story.trim() || media || voice ? saveDraft() : setError('Add something first.'))} style={{ marginTop: 8 }} />
        ) : null}
        {!existing && fromDraft && !busy ? <SecondaryButton label="Delete draft" color={colors.muted} onPress={discardDraft} /> : null}
        {busy && progress ? <Text style={[s.mediaSub, { textAlign: 'center', marginTop: 10 }]}>{progress} Keep the app open.</Text> : null}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function Thumb({ uri, videoKey, video, onRemove, disabled }: { uri: string | null; videoKey: string; video: boolean; onRemove: () => void; disabled: boolean }) {
  const s = useStyles();
  return (
    <View style={s.thumb}>
      {video ? (
        <>
          <VideoStillImage videoKey={videoKey} uri={uri} />
          <View style={s.thumbPlay}>
            <PlayIcon size={16} />
          </View>
        </>
      ) : uri ? (
        <Image source={{ uri }} style={StyleSheet.absoluteFill} contentFit="cover" />
      ) : null}
      <Pressable accessibilityRole="button" accessibilityLabel="Remove this photo" onPress={onRemove} disabled={disabled} hitSlop={8} style={s.thumbX}>
        <Text style={s.thumbXText}>×</Text>
      </Pressable>
    </View>
  );
}

const useStyles = makeStyles((colors) => ({
  extras: { gap: 8, paddingTop: 10, alignItems: 'center' },
  thumb: { width: 72, height: 72, borderRadius: 18, overflow: 'hidden', backgroundColor: colors.sageSoft, alignItems: 'center', justifyContent: 'center' },
  thumbPlay: { width: 30, height: 30, borderRadius: 15, backgroundColor: 'rgba(59,53,48,.55)', alignItems: 'center', justifyContent: 'center', paddingLeft: 2 },
  thumbX: { position: 'absolute', top: 4, right: 4, width: 24, height: 24, borderRadius: 12, backgroundColor: 'rgba(59,53,48,.7)', alignItems: 'center', justifyContent: 'center' },
  thumbXText: { color: '#fff', fontSize: 16, lineHeight: 18, ...fonts.bodyBold },
  addRow: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, borderRadius: 18, backgroundColor: colors.paper, borderWidth: 1, borderColor: colors.line },
  addCircle: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.peach, alignItems: 'center', justifyContent: 'center' },
  addTitle: { ...fonts.bodyBold, fontSize: 15, color: colors.ink },
  addHint: { ...fonts.body, fontSize: 12.5, color: colors.muted, marginTop: 1 },
  coverX: { position: 'absolute', top: 10, right: 10, width: 28, height: 28, borderRadius: 14, backgroundColor: 'rgba(59,53,48,.7)', alignItems: 'center', justifyContent: 'center' },
  personInput: { flex: 1, minHeight: 44, paddingHorizontal: 14, borderRadius: 22, borderWidth: 1.5, borderColor: colors.line, backgroundColor: colors.paper, ...fonts.body, fontSize: 15, color: colors.ink },
  personAdd: { minHeight: 44, paddingHorizontal: 18, borderRadius: 22, backgroundColor: colors.sage, alignItems: 'center', justifyContent: 'center' },
  personAddText: { ...fonts.bodyBold, fontSize: 15, color: colors.onSage },
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  h1: { ...fonts.display, fontSize: 24, color: colors.ink },
  cancel: { height: 44, paddingHorizontal: 12, justifyContent: 'center' },
  cancelText: { ...fonts.bodySemi, fontSize: 15, color: colors.muted },
  media: {
    marginTop: 16,
    height: 190,
    borderRadius: 24,
    backgroundColor: colors.paper,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    overflow: 'hidden',
  },
  mediaSub: { ...fonts.body, fontSize: 12, color: colors.muted },
  play: { width: 56, height: 56, borderRadius: 28, backgroundColor: 'rgba(59,53,48,.55)', alignItems: 'center', justifyContent: 'center', paddingLeft: 3 },
  changePill: { position: 'absolute', bottom: 10, right: 10, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 14, backgroundColor: 'rgba(255,255,255,.92)' },
  // Always dark: the pill behind it is white in light and dark mode.
  changeText: { ...fonts.bodyBold, fontSize: 13, color: '#29364D' },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  choice: { flex: 1, minHeight: 48, borderRadius: 24, borderWidth: 1.5, borderColor: colors.line, backgroundColor: colors.paper, alignItems: 'center', justifyContent: 'center' },
  helpRow: { flexDirection: 'row', gap: 8, marginTop: -4 },
  helpBtn: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 42, paddingHorizontal: 16, borderRadius: 21, backgroundColor: colors.sageSoft },
  helpSpark: { ...fonts.display, fontSize: 16, color: colors.sageDark },
  helpText: { ...fonts.bodyBold, fontSize: 14, color: colors.sageDark },
  undoBtn: { minHeight: 42, paddingHorizontal: 14, borderRadius: 21, borderWidth: 1.5, borderColor: colors.line, justifyContent: 'center' },
  undoText: { ...fonts.bodyBold, fontSize: 14, color: colors.muted },
  choiceText: { ...fonts.bodySemi, fontSize: 14, color: colors.ink },
}));
