import { Image } from 'expo-image';
import { ListSkeleton } from '../../components/Skeleton';
import * as Print from 'expo-print';
import { router, useLocalSearchParams } from 'expo-router';
import * as Sharing from 'expo-sharing';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, Share, StyleSheet, Switch, Text, TextInput, View } from 'react-native';
import { Dialog } from '../../lib/dialog';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BackIcon } from '../../components/Icons';
import { MomentRow } from '../../components/MomentRow';
import { ErrorText, PrimaryButton } from '../../components/ui';
import { useApp } from '../../lib/AppContext';
import { usePlan } from '../../lib/PlanContext';
import { canEdit, getMilestonesByIds, getRecap, makeRecap, type Milestone, type Recap, saveRecap } from '../../lib/data';
import { formatDate, monthName } from '../../lib/dates';
import { fonts, lift } from '../../theme';
import { makeStyles, useTheme } from '../../lib/ThemeContext';

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

/** One month's recap: the story, its highlights and photos. Parents can write, edit, share and export it. */
export default function RecapScreen() {
  const s = useStyles();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const { month } = useLocalSearchParams<{ month: string }>();
  const { child, userId } = useApp();
  const plan = usePlan();
  const editor = canEdit(child?.role);
  const [recap, setRecap] = useState<Recap | null | undefined>(undefined);
  const [moments, setMoments] = useState<Milestone[]>([]);
  const [title, setTitle] = useState('');
  const [story, setStory] = useState('');
  const [writing, setWriting] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const show = useCallback(
    async (r: Recap | null) => {
      setRecap(r);
      setTitle(r?.title ?? '');
      setStory(r?.story ?? '');
      setMoments(r ? await getMilestonesByIds(r.moment_ids, userId ?? undefined).catch(() => []) : []);
    },
    [userId],
  );

  useEffect(() => {
    if (!child || !month) return;
    getRecap(child.id, month)
      .then(show)
      .catch(() => {
        setError('Recaps need a one-time database update (step 3). See the setup steps.');
        setRecap(null);
      });
  }, [child, month, show]);

  const byId = useMemo(() => new Map(moments.map((m) => [m.id, m])), [moments]);
  const photos = moments.filter((m) => m.media_type === 'photo' && m.media_url).slice(0, 8);
  const dirty = !!recap && (title !== recap.title || story !== recap.story);

  if (!child || !month) return null;

  async function write() {
    if (!child) return;
    if (!plan.allow('recap')) return;
    setWriting(true);
    setError('');
    try {
      await show(await makeRecap(child.id, month));
      plan.refresh();
    } catch (e) {
      if (plan.handleError(e)) return;
      setError(e instanceof Error ? e.message : 'Could not write the recap.');
    } finally {
      setWriting(false);
    }
  }

  function rewrite() {
    Dialog.alert('Write it again?', 'A new story replaces this one, including your edits.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Write again', onPress: write },
    ]);
  }

  async function save(changes: Partial<Pick<Recap, 'title' | 'story' | 'shared_with_family'>>) {
    if (!recap) return;
    setSaving(true);
    setError('');
    try {
      await saveRecap(recap.id, changes);
      setRecap({ ...recap, ...changes });
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not save.');
    } finally {
      setSaving(false);
    }
  }

  async function shareText() {
    if (!recap || !child) return;
    await Share.share({ message: `${title}\n${child.name} · ${monthName(month)}\n\n${story}` }).catch(() => {});
  }

  async function exportPdf() {
    if (!recap || !child) return;
    const highlightHtml = recap.highlights
      .map((h) => `<li><b>${esc(byId.get(h.moment_id)?.title ?? '')}</b> ${esc(h.text)}</li>`)
      .join('');
    const photoHtml = photos.map((p) => `<figure><img src="${esc(p.media_url!)}"/><figcaption>${esc(p.title)} · ${esc(formatDate(p.happened_on))}</figcaption></figure>`).join('');
    const html = `<!DOCTYPE html><html><head><meta charset="utf-8"><style>
      body{font-family:-apple-system,Helvetica,Arial,sans-serif;color:#3B3530;margin:48px;}
      .k{color:#5F8268;font-weight:700;letter-spacing:.08em;text-transform:uppercase;font-size:12px}
      h1{font-size:34px;margin:6px 0 18px} p{font-size:15px;line-height:1.6}
      ul{padding-left:18px} li{margin:6px 0;font-size:14px}
      .g{display:grid;grid-template-columns:1fr 1fr;gap:14px;margin-top:22px}
      figure{margin:0} img{width:100%;height:220px;object-fit:cover;border-radius:16px}
      figcaption{font-size:11px;color:#756B63;margin-top:4px}
    </style></head><body>
      <div class="k">${esc(child.name)} · ${esc(monthName(month))}</div>
      <h1>${esc(title)}</h1>
      ${story.split(/\n\s*\n/).map((para) => `<p>${esc(para)}</p>`).join('')}
      ${highlightHtml ? `<h3>Highlights</h3><ul>${highlightHtml}</ul>` : ''}
      ${photoHtml ? `<div class="g">${photoHtml}</div>` : ''}
    </body></html>`;
    try {
      const { uri } = await Print.printToFileAsync({ html });
      if (await Sharing.isAvailableAsync()) await Sharing.shareAsync(uri, { mimeType: 'application/pdf', UTI: 'com.adobe.pdf' });
      else setError('Sharing files isn’t available on this phone.');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not make the PDF.');
    }
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: colors.cream }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 18, paddingTop: insets.top + 8, paddingBottom: insets.bottom + 32, gap: 12 }}>
        <View style={s.top}>
          <Pressable accessibilityRole="button" accessibilityLabel="Back" onPress={() => router.back()} style={s.back}>
            <BackIcon />
          </Pressable>
          <Text style={s.kicker}>{child.name} · {monthName(month)}</Text>
        </View>

        {recap === undefined ? <View style={{ marginTop: 40 }}><ListSkeleton /></View> : null}

        {recap === null && (
          <View style={s.empty}>
            <Text accessibilityRole="header" style={s.h1}>{monthName(month)}</Text>
            {editor ? (
              <>
                <Text style={s.hint}>
                  EverNest writes a short story of this month from your moments, using only what you saved. Moments marked “just parents” are left out, so it’s safe to share.
                </Text>
                <PrimaryButton label={writing ? 'Writing…' : 'Write this month’s recap'} busy={writing} onPress={write} style={{ alignSelf: 'stretch', marginTop: 8 }} />
                {writing ? <Text style={[s.hint, { textAlign: 'center' }]}>This takes about 10 seconds.</Text> : null}
              </>
            ) : (
              <Text style={s.hint}>There’s no recap for this month yet.</Text>
            )}
          </View>
        )}

        <ErrorText>{error}</ErrorText>

        {recap && (
          <>
            {editor ? (
              <TextInput value={title} onChangeText={setTitle} maxLength={120} accessibilityLabel="Recap title" style={[s.h1, s.editable]} multiline />
            ) : (
              <Text accessibilityRole="header" style={s.h1}>{recap.title}</Text>
            )}
            {editor ? (
              <TextInput value={story} onChangeText={setStory} multiline accessibilityLabel="Recap story" style={[s.story, s.editable]} />
            ) : (
              <Text style={s.story}>{recap.story}</Text>
            )}
            {editor && dirty ? <PrimaryButton label="Save changes" busy={saving} onPress={() => save({ title: title.trim(), story: story.trim() })} /> : null}

            {photos.length > 0 && (
              <View style={s.photos}>
                {photos.map((p, i) => (
                  <Pressable
                    key={p.id}
                    accessibilityRole="button"
                    accessibilityLabel={`Photo: ${p.title}`}
                    onPress={() => router.push({ pathname: '/milestone/[id]', params: { id: p.id } })}
                    style={[s.photo, { transform: [{ rotate: `${[-2, 1.5, -1, 2][i % 4]}deg` }] }]}
                  >
                    <Image source={{ uri: p.media_url!, cacheKey: p.media_path ?? undefined }} style={StyleSheet.absoluteFill} contentFit="cover" />
                  </Pressable>
                ))}
              </View>
            )}

            {recap.highlights.length > 0 && (
              <View style={{ gap: 8 }}>
                <Text style={s.section}>Highlights</Text>
                {recap.highlights.map((h) => {
                  const m = byId.get(h.moment_id);
                  return (
                    <View key={h.moment_id} style={{ gap: 4 }}>
                      <Text style={s.hint}>{h.text}</Text>
                      {m ? <MomentRow m={m} birth={child.birthdate} /> : null}
                    </View>
                  );
                })}
              </View>
            )}

            <View style={s.actions}>
              <Pressable accessibilityRole="button" onPress={shareText} style={s.action}>
                <Text style={s.actionText}>Share text</Text>
              </Pressable>
              <Pressable accessibilityRole="button" onPress={exportPdf} style={s.action}>
                <Text style={s.actionText}>Save as PDF</Text>
              </Pressable>
              {editor && (
                <Pressable accessibilityRole="button" onPress={rewrite} disabled={writing} style={s.action}>
                  <Text style={s.actionText}>{writing ? 'Writing…' : 'Write again'}</Text>
                </Pressable>
              )}
            </View>

            {editor && (
              <View style={s.shareRow}>
                <View style={{ flex: 1 }}>
                  <Text style={s.shareTitle}>Share with family</Text>
                  <Text style={s.hint}>Family members in this nest can read it in the app.</Text>
                </View>
                <Switch
                  value={recap.shared_with_family}
                  onValueChange={(v) => save({ shared_with_family: v })}
                  trackColor={{ true: colors.sage, false: colors.line }}
                  accessibilityLabel="Share with family"
                />
              </View>
            )}
          </>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const useStyles = makeStyles((colors, mode) => ({
  top: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  back: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.paperWarm, alignItems: 'center', justifyContent: 'center' },
  kicker: { ...fonts.bodyBold, fontSize: 13, color: colors.sageDark, textTransform: 'uppercase', letterSpacing: 0.5 },
  h1: { ...fonts.display, fontSize: 30, lineHeight: 34, color: colors.ink },
  editable: { borderRadius: 16, paddingHorizontal: 10, paddingVertical: 6, backgroundColor: colors.paper },
  story: { ...fonts.body, fontSize: 16, lineHeight: 25, color: colors.ink },
  hint: { ...fonts.body, fontSize: 14, color: colors.muted, lineHeight: 20 },
  empty: { ...lift(mode), gap: 10, padding: 18, borderRadius: 24, backgroundColor: colors.paper },
  section: { ...fonts.bodyBold, fontSize: 13, color: colors.muted, textTransform: 'uppercase', letterSpacing: 0.5, marginTop: 8 },
  photos: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 6 },
  photo: { width: '47%', aspectRatio: 1, borderRadius: 18, overflow: 'hidden', borderWidth: 5, borderColor: '#fff', backgroundColor: colors.sageSoft },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 10 },
  action: { minHeight: 44, paddingHorizontal: 16, borderRadius: 22, backgroundColor: colors.paperWarm, justifyContent: 'center' },
  actionText: { ...fonts.bodyBold, fontSize: 14, color: colors.ink },
  shareRow: { ...lift(mode), flexDirection: 'row', alignItems: 'center', gap: 12, padding: 16, borderRadius: 22, backgroundColor: colors.paper, marginTop: 6 },
  shareTitle: { ...fonts.heading, fontSize: 16, color: colors.ink },
}));
