import AsyncStorage from '@react-native-async-storage/async-storage';
import { ListSkeleton } from '../components/Skeleton';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BackIcon } from '../components/Icons';
import { MediaThumb } from '../components/MediaThumb';
import { ErrorText, PrimaryButton } from '../components/ui';
import { useApp } from '../lib/AppContext';
import { Illustration } from '../components/Illustration';
import { type Album, addToAlbum, canEdit, createAlbum, listAlbums, listMilestones, type Milestone } from '../lib/data';
import { type Suggestion, suggestAlbums } from '../lib/organize';
import { fonts, lift } from '../theme';
import { makeStyles, useTheme } from '../lib/ThemeContext';

const dismissKey = (childId: string) => `evernest.dismissedSuggestions.${childId}`;

/** Albums for this nest, plus suggested albums a parent can approve, edit or reject. */
export default function Albums() {
  const s = useStyles();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const { child, userId } = useApp();
  const editor = canEdit(child?.role);
  const params = useLocalSearchParams<{ add?: string }>();
  const addMomentId = typeof params.add === 'string' ? params.add : null;
  const [albums, setAlbums] = useState<Album[] | null>(null);
  const [moments, setMoments] = useState<Milestone[]>([]);
  const [dismissed, setDismissed] = useState<Set<string>>(new Set());
  const [newTitle, setNewTitle] = useState('');
  const [editing, setEditing] = useState<Suggestion | null>(null);
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    if (!child) return;
    try {
      setError('');
      const [a, m, d] = await Promise.all([
        listAlbums(child.id),
        listMilestones(child.id, userId ?? undefined),
        AsyncStorage.getItem(dismissKey(child.id)).catch(() => null),
      ]);
      setAlbums(a);
      setMoments(m);
      setDismissed(new Set(d ? (JSON.parse(d) as string[]) : []));
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e);
      setError(/albums|relation|schema cache/i.test(msg) ? 'Albums need a one-time database update. Run the step 2 setup file in Supabase.' : msg);
      setAlbums([]);
    }
  }, [child, userId]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  const byId = useMemo(() => new Map(moments.map((m) => [m.id, m])), [moments]);
  const suggestions = useMemo(() => {
    if (!child || !albums || !editor) return [];
    const items = new Map(albums.map((a) => [a.id, new Set(a.item_ids ?? [])]));
    return suggestAlbums(moments, albums, items, dismissed, child.name, child.birthdate).slice(0, 8);
  }, [moments, albums, dismissed, child, editor]);

  if (!child) return null;

  async function make(title: string, kind: Album['kind'], ids: string[]) {
    if (!child || !title.trim()) return;
    setBusy(title);
    setError('');
    try {
      const a = await createAlbum(child.id, title, kind, ids);
      if (addMomentId) {
        await addToAlbum(a.id, [addMomentId]);
        router.back();
        return;
      }
      setNewTitle('');
      setEditing(null);
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not make the album.');
    } finally {
      setBusy('');
    }
  }

  async function reject(sg: Suggestion) {
    if (!child) return;
    const next = new Set(dismissed);
    next.add(sg.key);
    setDismissed(next);
    await AsyncStorage.setItem(dismissKey(child.id), JSON.stringify([...next])).catch(() => {});
  }

  async function addHere(a: Album) {
    if (!addMomentId) return;
    try {
      await addToAlbum(a.id, [addMomentId]);
      router.back();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not add to the album.');
    }
  }

  return (
    <View style={{ flex: 1, backgroundColor: colors.cream }}>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 18, paddingTop: insets.top + 8, paddingBottom: insets.bottom + 32, gap: 14 }}>
        <View style={s.top}>
          <Pressable accessibilityRole="button" accessibilityLabel="Back" onPress={() => router.back()} style={s.back}>
            <BackIcon />
          </Pressable>
          <Text accessibilityRole="header" style={s.h1}>{addMomentId ? 'Add to an album' : 'Albums'}</Text>
        </View>

        {editor && (
          <View style={s.newRow}>
            <TextInput
              accessibilityLabel="New album name"
              value={newTitle}
              onChangeText={setNewTitle}
              placeholder="New album, e.g. Beach week"
              placeholderTextColor={colors.muted}
              maxLength={80}
              style={s.input}
              onSubmitEditing={() => make(newTitle, 'custom', [])}
            />
            <Pressable accessibilityRole="button" disabled={!newTitle.trim() || !!busy} onPress={() => make(newTitle, 'custom', [])} style={[s.make, !newTitle.trim() && { opacity: 0.5 }]}>
              <Text style={s.makeText}>Make</Text>
            </Pressable>
          </View>
        )}

        <ErrorText>{error}</ErrorText>
        {albums === null ? <View style={{ marginTop: 30 }}><ListSkeleton /></View> : null}

        {albums && albums.length === 0 && !error ? (
          <View style={s.empty}>
            <Illustration name="blocks" size={96} tinted={false} />
            <Text style={s.emptyTitle}>No albums yet</Text>
            <Text style={s.hint}>{editor ? 'Make one above, or approve a suggestion below.' : 'Albums the parents make will show up here.'}</Text>
          </View>
        ) : null}

        <View style={s.grid}>
          {(albums ?? []).map((a) => {
            const cover = (a.item_ids ?? []).map((id) => byId.get(id)).find((m) => m?.media_url) ?? null;
            return (
              <Pressable
                key={a.id}
                accessibilityRole="button"
                accessibilityLabel={`${a.title}, ${a.item_count} moments`}
                onPress={() => (addMomentId ? addHere(a) : router.push({ pathname: '/album/[id]', params: { id: a.id } }))}
                style={({ pressed }) => [s.card, pressed && { opacity: 0.85 }]}
              >
                {cover ? <MediaThumb m={cover} style={s.cover} iconSize={24} /> : <View style={[s.cover, { backgroundColor: colors.sageSoft }]} />}
                <Text style={s.cardTitle} numberOfLines={2}>{a.title}</Text>
                <Text style={s.hint2}>{a.item_count} {a.item_count === 1 ? 'moment' : 'moments'}</Text>
              </Pressable>
            );
          })}
        </View>

        {editor && suggestions.length > 0 && !addMomentId && (
          <View style={{ gap: 10, marginTop: 6 }}>
            <Text accessibilityRole="header" style={s.h2}>Suggested albums</Text>
            <Text style={s.hint2}>Grouped from dates, places and words in your moments. Nothing is made until you approve it.</Text>
            {suggestions.map((sg) => {
              const isEditing = editing?.key === sg.key;
              const ids = isEditing ? editing.ids : sg.ids;
              return (
                <View key={sg.key} style={s.suggest}>
                  {isEditing ? (
                    <TextInput
                      accessibilityLabel="Album name"
                      value={editing.title}
                      onChangeText={(title) => setEditing({ ...editing, title })}
                      maxLength={80}
                      style={[s.input, { flex: 0 }]}
                    />
                  ) : (
                    <Text style={s.cardTitle}>{sg.title}</Text>
                  )}
                  <Text style={s.hint2}>{sg.reason} · {ids.length} moments</Text>
                  <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6 }}>
                    {sg.ids.map((id) => {
                      const m = byId.get(id);
                      if (!m) return null;
                      const included = ids.includes(id);
                      return (
                        <Pressable
                          key={id}
                          disabled={!isEditing}
                          accessibilityRole={isEditing ? 'checkbox' : undefined}
                          accessibilityState={isEditing ? { checked: included } : undefined}
                          accessibilityLabel={m.title}
                          onPress={() => setEditing({ ...editing!, ids: included ? ids.filter((x) => x !== id) : [...ids, id] })}
                          style={[s.mini, !included && { opacity: 0.35 }]}
                        >
                          <MediaThumb m={m} style={StyleSheet.absoluteFill} iconSize={16} />
                        </Pressable>
                      );
                    })}
                  </ScrollView>
                  {isEditing ? <Text style={s.hint2}>Tap a photo to leave it out or put it back.</Text> : null}
                  <View style={{ flexDirection: 'row', gap: 8 }}>
                    <PrimaryButton
                      label={isEditing ? 'Make album' : 'Approve'}
                      busy={busy === (isEditing ? editing.title : sg.title)}
                      disabled={ids.length === 0 || (isEditing && !editing.title.trim())}
                      onPress={() => (isEditing ? make(editing.title, sg.kind, editing.ids) : make(sg.title, sg.kind, sg.ids))}
                      style={{ flex: 1, height: 46 }}
                    />
                    <Pressable accessibilityRole="button" onPress={() => setEditing(isEditing ? null : { ...sg })} style={s.ghost}>
                      <Text style={s.ghostText}>{isEditing ? 'Cancel' : 'Edit'}</Text>
                    </Pressable>
                    {!isEditing && (
                      <Pressable accessibilityRole="button" accessibilityLabel={`Not now: ${sg.title}`} onPress={() => reject(sg)} style={s.ghost}>
                        <Text style={s.ghostText}>No thanks</Text>
                      </Pressable>
                    )}
                  </View>
                </View>
              );
            })}
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const useStyles = makeStyles((colors, mode) => ({
  top: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  back: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.paperWarm, alignItems: 'center', justifyContent: 'center' },
  h1: { ...fonts.display, fontSize: 28, color: colors.ink },
  h2: { ...fonts.display, fontSize: 22, color: colors.ink },
  newRow: { flexDirection: 'row', gap: 8, alignItems: 'center' },
  input: { flex: 1, minHeight: 48, paddingHorizontal: 16, borderRadius: 24, borderWidth: 1.5, borderColor: colors.line, backgroundColor: colors.paper, ...fonts.body, fontSize: 15, color: colors.ink },
  make: { minHeight: 48, paddingHorizontal: 20, borderRadius: 24, backgroundColor: colors.sage, alignItems: 'center', justifyContent: 'center' },
  makeText: { ...fonts.bodyBold, fontSize: 15, color: colors.onSage },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  card: { ...lift(mode), width: '47.5%', padding: 8, borderRadius: 22, backgroundColor: colors.paper, gap: 4 },
  cover: { width: '100%', aspectRatio: 1, borderRadius: 16 },
  cardTitle: { ...fonts.heading, fontSize: 17, color: colors.ink },
  hint: { ...fonts.body, fontSize: 14, color: colors.muted, textAlign: 'center', lineHeight: 20 },
  hint2: { ...fonts.body, fontSize: 13, color: colors.muted },
  empty: { ...lift(mode), alignItems: 'center', padding: 20, gap: 4, borderRadius: 22, backgroundColor: colors.paper },
  emptyTitle: { ...fonts.display, fontSize: 20, color: colors.ink },
  suggest: { padding: 14, gap: 8, borderRadius: 22, backgroundColor: colors.paper, borderWidth: 2, borderStyle: 'dashed', borderColor: colors.sage },
  mini: { width: 54, height: 54, borderRadius: 14, overflow: 'hidden' },
  ghost: { minHeight: 46, paddingHorizontal: 14, borderRadius: 23, backgroundColor: colors.paperWarm, alignItems: 'center', justifyContent: 'center' },
  ghostText: { ...fonts.bodyBold, fontSize: 14, color: colors.ink },
}));
