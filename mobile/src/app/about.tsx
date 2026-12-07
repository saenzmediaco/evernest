import { router } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BackIcon } from '../components/Icons';
import { Chip, ErrorText, Field, PrimaryButton, friendlyError } from '../components/ui';
import { useApp } from '../lib/AppContext';
import { canEdit, setChildAbout, splitInterests } from '../lib/data';
import { timeAgo } from '../lib/dates';
import { success } from '../lib/haptics';
import { makeStyles, useTheme } from '../lib/ThemeContext';
import { fonts, lift } from '../theme';

/** Quick picks for clothing (US sizes); anything else can be typed. */
const CLOTHES = ['Newborn', '0–3 M', '3–6 M', '6–9 M', '9–12 M', '12 M', '12–18 M', '18 M', '18–24 M', '24 M', '2T', '3T', '4T', '5T'];
/** Quick picks for shoes (US baby and toddler sizes). */
const SHOES = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12'];

/**
 * Sizes and interests: what fits right now and what the child loves, so family can pick gifts.
 * Everyone in the nest can read it; parents and co-parents can change it.
 */
export default function About() {
  const s = useStyles();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const { child, reloadChildren } = useApp();
  const [clothing, setClothing] = useState(child?.clothing_size ?? '');
  const [shoe, setShoe] = useState(child?.shoe_size ?? '');
  const [interests, setInterests] = useState(child?.interests ?? '');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  if (!child) return null;
  const editor = canEdit(child.role);
  const loves = splitInterests(child.interests);

  async function save() {
    if (!child) return;
    setBusy(true);
    setError(null);
    try {
      await setChildAbout(child.id, { clothing_size: clothing, shoe_size: shoe, interests });
      await reloadChildren(child.id);
      success();
      router.back();
    } catch (e) {
      setError(friendlyError((e as Error).message));
    } finally {
      setBusy(false);
    }
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: colors.cream }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 18, paddingTop: insets.top + 8, paddingBottom: insets.bottom + 28, gap: 14 }}>
        <View style={s.top}>
          <Pressable accessibilityRole="button" accessibilityLabel="Back" onPress={() => router.back()} style={s.back}>
            <BackIcon />
          </Pressable>
          <Text accessibilityRole="header" style={s.h1} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7}>
            About {child.name}
          </Text>
        </View>

        {editor ? (
          <>
            <Text style={s.hint}>Sizes and favorite things, so family know what fits and what {child.name} loves. Everyone in the nest can see this.</Text>
            <View style={s.card}>
              <Field label="Clothing size" value={clothing} onChangeText={setClothing} placeholder="For example 12–18 M" maxLength={40} />
              <View style={s.chips}>
                {CLOTHES.map((c) => (
                  <Chip key={c} label={c} selected={clothing === c} onPress={() => setClothing(clothing === c ? '' : c)} />
                ))}
              </View>
            </View>
            <View style={s.card}>
              <Field label="Shoe size (US)" value={shoe} onChangeText={setShoe} placeholder="For example 4" maxLength={40} />
              <View style={s.chips}>
                {SHOES.map((c) => (
                  <Chip key={c} label={c} selected={shoe === c} onPress={() => setShoe(shoe === c ? '' : c)} />
                ))}
              </View>
            </View>
            <View style={s.card}>
              <Field
                label="Interests"
                value={interests}
                onChangeText={setInterests}
                placeholder="Books, animals, music, bath toys"
                multiline
                maxLength={600}
              />
              <Text style={s.small}>Separate them with commas.</Text>
            </View>
            {error ? <ErrorText>{error}</ErrorText> : null}
            <PrimaryButton label="Save" onPress={save} busy={busy} />
          </>
        ) : (
          <>
            <View style={s.card}>
              <Row label="Clothing size" value={child.clothing_size} empty="Not added yet" />
              <View style={s.line} />
              <Row label="Shoe size (US)" value={child.shoe_size} empty="Not added yet" />
            </View>
            <View style={s.card}>
              <Text style={s.label}>Loves</Text>
              {loves.length ? (
                <View style={s.chips}>
                  {loves.map((l) => (
                    <View key={l} style={s.tag}>
                      <Text style={s.tagText}>{l}</Text>
                    </View>
                  ))}
                </View>
              ) : (
                <Text style={s.small}>Nothing added yet.</Text>
              )}
            </View>
            {child.about_updated_at ? <Text style={s.small}>Updated {timeAgo(child.about_updated_at)}</Text> : null}
          </>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function Row({ label, value, empty }: { label: string; value?: string; empty: string }) {
  const s = useStyles();
  return (
    <View style={s.row}>
      <Text style={s.label}>{label}</Text>
      <Text style={[s.value, !value && s.muted]}>{value || empty}</Text>
    </View>
  );
}

const useStyles = makeStyles((colors, mode) => ({
  top: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  back: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.paperWarm, alignItems: 'center', justifyContent: 'center' },
  h1: { ...fonts.display, fontSize: 28, color: colors.ink, flexShrink: 1 },
  hint: { ...fonts.body, fontSize: 14, color: colors.muted, lineHeight: 20 },
  card: { ...lift(mode), padding: 16, borderRadius: 20, backgroundColor: colors.paper, gap: 12 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  small: { ...fonts.body, fontSize: 12.5, color: colors.muted },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  line: { height: 1, backgroundColor: colors.lineSoft },
  label: { ...fonts.bodyBold, fontSize: 14, color: colors.muted },
  value: { ...fonts.display, fontSize: 20, color: colors.ink },
  muted: { ...fonts.body, fontSize: 15, color: colors.muted },
  tag: { paddingHorizontal: 12, paddingVertical: 7, borderRadius: 99, backgroundColor: colors.sageSoft },
  tagText: { ...fonts.bodyBold, fontSize: 14, color: colors.ink },
}));
