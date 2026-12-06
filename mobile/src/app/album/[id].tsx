import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { ListSkeleton } from '../../components/Skeleton';
import { useCallback, useMemo, useState } from 'react';
import { FlatList, Pressable, Text, TextInput, View } from 'react-native';
import { Dialog } from '../../lib/dialog';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BackIcon } from '../../components/Icons';
import { MomentRow } from '../../components/MomentRow';
import { ErrorText, PrimaryButton } from '../../components/ui';
import { useApp } from '../../lib/AppContext';
import { type Album, addToAlbum, canEdit, deleteAlbum, getAlbum, listMilestones, type Milestone, removeFromAlbum, renameAlbum, searchMemories } from '../../lib/data';
import { fonts } from '../../theme';
import { makeStyles, useTheme } from '../../lib/ThemeContext';

/** One album: its moments, and for parents rename, add, take out and delete. */
export default function AlbumScreen() {
  const s = useStyles();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { child, userId } = useApp();
  const editor = canEdit(child?.role);
  const [album, setAlbum] = useState<Album | null | undefined>(undefined);
  const [items, setItems] = useState<Milestone[] | null>(null);
  const [all, setAll] = useState<Milestone[]>([]);
  const [adding, setAdding] = useState(false);
  const [chosen, setChosen] = useState<string[]>([]);
  const [title, setTitle] = useState('');
  const [renaming, setRenaming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    if (!child) return;
    try {
      const a = await getAlbum(id);
      setAlbum(a);
      if (a) {
        setTitle(a.title);
        setItems(await searchMemories(child.id, { albumId: a.id }, userId ?? undefined));
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
      setAlbum((x) => (x === undefined ? null : x));
    }
  }, [child, id, userId]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  const inAlbum = useMemo(() => new Set((items ?? []).map((m) => m.id)), [items]);
  const addable = useMemo(() => all.filter((m) => !inAlbum.has(m.id)), [all, inAlbum]);

  if (!child) return null;

  async function startAdding() {
    if (!child) return;
    setAdding(true);
    setChosen([]);
    try {
      setAll(await listMilestones(child.id, userId ?? undefined));
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not load moments.');
    }
  }

  async function saveAdds() {
    if (!album) return;
    setBusy(true);
    try {
      await addToAlbum(album.id, chosen);
      setAdding(false);
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not add those moments.');
    } finally {
      setBusy(false);
    }
  }

  async function saveTitle() {
    if (!album || !title.trim()) return;
    try {
      await renameAlbum(album.id, title);
      setAlbum({ ...album, title: title.trim() });
      setRenaming(false);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not rename.');
    }
  }

  function takeOut(m: Milestone) {
    if (!album) return;
    Dialog.alert('Take this out of the album?', 'The moment itself stays on the timeline.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Take out',
        onPress: async () => {
          try {
            await removeFromAlbum(album.id, m.id);
            setItems((list) => (list ?? []).filter((x) => x.id !== m.id));
          } catch (e) {
            setError(e instanceof Error ? e.message : 'Could not take it out.');
          }
        },
      },
    ]);
  }

  function confirmDelete() {
    if (!album) return;
    Dialog.alert('Delete this album?', 'Only the album goes. Every moment stays on the timeline.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete album',
        style: 'destructive',
        onPress: async () => {
          try {
            await deleteAlbum(album.id);
            router.back();
          } catch (e) {
            setError(e instanceof Error ? e.message : 'Could not delete the album.');
          }
        },
      },
    ]);
  }

  const header = (
    <View style={{ gap: 10, paddingBottom: 6 }}>
      <View style={s.top}>
        <Pressable accessibilityRole="button" accessibilityLabel="Back" onPress={() => router.back()} style={s.back}>
          <BackIcon />
        </Pressable>
        {renaming ? (
          <TextInput value={title} onChangeText={setTitle} autoFocus maxLength={80} onSubmitEditing={saveTitle} onBlur={saveTitle} style={s.titleInput} accessibilityLabel="Album name" />
        ) : (
          <Pressable style={{ flex: 1 }} disabled={!editor} onPress={() => setRenaming(true)} accessibilityHint={editor ? 'Tap to rename' : undefined}>
            <Text accessibilityRole="header" style={s.h1} numberOfLines={2}>{album?.title ?? 'Album'}</Text>
          </Pressable>
        )}
      </View>
      {items ? <Text style={s.hint}>{items.length} {items.length === 1 ? 'moment' : 'moments'}{editor ? ' · tap the name to rename' : ''}</Text> : null}
      {editor && !adding && (
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <Pressable accessibilityRole="button" onPress={startAdding} style={s.pill}>
            <Text style={s.pillText}>+ Add moments</Text>
          </Pressable>
          <Pressable accessibilityRole="button" onPress={confirmDelete} style={[s.pill, { backgroundColor: 'transparent' }]}>
            <Text style={[s.pillText, { color: colors.danger }]}>Delete album</Text>
          </Pressable>
        </View>
      )}
      {adding && <Text style={s.hint}>Tap the moments to add, then save.</Text>}
      <ErrorText>{error}</ErrorText>
    </View>
  );

  if (album === null) {
    return (
      <View style={[s.center, { paddingTop: insets.top }]}>
        <Text style={s.h1}>This album is gone.</Text>
        <PrimaryButton label="Back" onPress={() => router.back()} style={{ marginTop: 12, alignSelf: 'stretch' }} />
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: colors.cream }}>
      <FlatList
        data={adding ? addable : items ?? []}
        keyExtractor={(m) => m.id}
        contentContainerStyle={{ padding: 18, paddingTop: insets.top + 8, paddingBottom: insets.bottom + (adding ? 100 : 24), gap: 10 }}
        ListHeaderComponent={header}
        ListEmptyComponent={
          items === null ? (
            <View style={{ marginTop: 30 }}><ListSkeleton /></View>
          ) : (
            <Text style={[s.hint, { textAlign: 'center', marginTop: 20 }]}>
              {adding ? 'Every moment is already in this album.' : editor ? 'This album is empty. Tap “Add moments”.' : 'Nothing here yet.'}
            </Text>
          )
        }
        renderItem={({ item }) =>
          adding ? (
            <Pressable
              accessibilityRole="checkbox"
              accessibilityState={{ checked: chosen.includes(item.id) }}
              onPress={() => setChosen((l) => (l.includes(item.id) ? l.filter((x) => x !== item.id) : [...l, item.id]))}
              style={[s.pick, chosen.includes(item.id) && { borderColor: colors.sage, backgroundColor: colors.sageSoft }]}
            >
              <Text style={s.pickTitle} numberOfLines={1}>{chosen.includes(item.id) ? '✓ ' : ''}{item.title}</Text>
              <Text style={s.hint}>{item.happened_on}</Text>
            </Pressable>
          ) : (
            <MomentRow
              m={item}
              birth={child.birthdate}
              right={
                editor ? (
                  <Pressable accessibilityRole="button" accessibilityLabel={`Take ${item.title} out of the album`} hitSlop={8} onPress={() => takeOut(item)} style={s.x}>
                    <Text style={s.xText}>×</Text>
                  </Pressable>
                ) : null
              }
            />
          )
        }
      />
      {adding && (
        <View style={[s.footer, { paddingBottom: insets.bottom + 12 }]}>
          <Pressable accessibilityRole="button" onPress={() => setAdding(false)} style={[s.pill, { minHeight: 52, paddingHorizontal: 20 }]}>
            <Text style={s.pillText}>Cancel</Text>
          </Pressable>
          <PrimaryButton label={chosen.length ? `Add ${chosen.length}` : 'Add'} disabled={!chosen.length} busy={busy} onPress={saveAdds} style={{ flex: 1 }} />
        </View>
      )}
    </View>
  );
}

const useStyles = makeStyles((colors) => ({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, backgroundColor: colors.cream },
  top: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  back: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.paperWarm, alignItems: 'center', justifyContent: 'center' },
  h1: { ...fonts.display, fontSize: 26, color: colors.ink, lineHeight: 30 },
  titleInput: { flex: 1, minHeight: 46, paddingHorizontal: 14, borderRadius: 23, borderWidth: 2, borderColor: colors.sage, backgroundColor: colors.paper, ...fonts.heading, fontSize: 20, color: colors.ink },
  hint: { ...fonts.body, fontSize: 13, color: colors.muted },
  pill: { minHeight: 40, paddingHorizontal: 16, borderRadius: 20, backgroundColor: colors.paperWarm, justifyContent: 'center' },
  pillText: { ...fonts.bodyBold, fontSize: 14, color: colors.ink },
  pick: { padding: 14, borderRadius: 20, borderWidth: 2, borderColor: 'transparent', backgroundColor: colors.paper, gap: 2 },
  pickTitle: { ...fonts.heading, fontSize: 16, color: colors.ink },
  x: { width: 36, height: 36, borderRadius: 18, backgroundColor: colors.paperWarm, alignItems: 'center', justifyContent: 'center' },
  xText: { fontSize: 20, lineHeight: 22, color: colors.ink, ...fonts.bodyBold },
  footer: { position: 'absolute', left: 0, right: 0, bottom: 0, flexDirection: 'row', gap: 10, paddingHorizontal: 18, paddingTop: 12, backgroundColor: colors.cream },
}));
