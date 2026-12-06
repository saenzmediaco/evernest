import { router } from 'expo-router';
import { Linking, Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BackIcon } from '../components/Icons';
import { Illustration } from '../components/Illustration';
import { ACTIVITY_SOURCE, ageBandFor, AGE_BANDS } from '../lib/activities';
import { useApp } from '../lib/AppContext';
import { canEdit } from '../lib/data';
import { todayISO } from '../lib/dates';
import { makeStyles, useTheme } from '../lib/ThemeContext';
import { fonts, lift } from '../theme';

const ORANGE = '#F06455';

/** Play ideas for the current child's age, with the next age range as a peek ahead. */
export default function Activities() {
  const s = useStyles();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const { child } = useApp();
  if (!child) return null;
  const editor = canEdit(child.role);
  const band = child.birthdate ? ageBandFor(child.birthdate, todayISO()) : null;
  const next = band ? AGE_BANDS[AGE_BANDS.indexOf(band) + 1] : undefined;

  return (
    <View style={{ flex: 1, backgroundColor: colors.cream }}>
      <ScrollView contentContainerStyle={{ padding: 18, paddingTop: insets.top + 8, paddingBottom: insets.bottom + 28, gap: 12 }}>
        <View style={s.top}>
          <Pressable accessibilityRole="button" accessibilityLabel="Back" onPress={() => router.back()} style={s.back}>
            <BackIcon />
          </Pressable>
          <Text accessibilityRole="header" style={s.h1}>Things to try</Text>
        </View>
        {!band ? (
          <Text style={s.hint}>Add {child.name}’s birthday in Settings to see play ideas for their age.</Text>
        ) : (
          <>
            <Text style={s.hint}>
              Simple play ideas for {child.name} right now. Every child grows at their own pace, so pick what feels fun and stay close while you play.
            </Text>
            {[band, next].filter((b): b is NonNullable<typeof b> => !!b).map((b, i) => (
              <View key={b.label} style={{ gap: 10, marginTop: i ? 14 : 4 }}>
                <Text accessibilityRole="header" style={s.kicker}>
                  {i ? `COMING NEXT · ${b.label.toUpperCase()}` : b.label.toUpperCase()}
                </Text>
                {b.ideas.map((a) => (
                  <View key={a.title} style={[s.card, i ? { opacity: 0.75 } : null]}>
                    <Illustration name={a.art} size={56} style={{ width: 68, height: 68 }} />
                    <View style={{ flex: 1, gap: 3 }}>
                      <Text style={s.title}>{a.title}</Text>
                      <Text style={s.how}>{a.how}</Text>
                      {editor && !i ? (
                        <Pressable
                          accessibilityRole="button"
                          accessibilityLabel={`Save ${a.title} as a moment`}
                          hitSlop={8}
                          onPress={() => router.push({ pathname: '/add', params: { title: a.title, category: 'Other' } })}
                        >
                          <Text style={s.save}>+ Save as a moment</Text>
                        </Pressable>
                      ) : null}
                    </View>
                  </View>
                ))}
              </View>
            ))}
            <Pressable accessibilityRole="link" onPress={() => Linking.openURL(band.source)} style={{ marginTop: 8 }}>
              <Text style={s.source}>{ACTIVITY_SOURCE} See the CDC page ›</Text>
            </Pressable>
          </>
        )}
      </ScrollView>
    </View>
  );
}

const useStyles = makeStyles((colors, mode) => ({
  top: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  back: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.paperWarm, alignItems: 'center', justifyContent: 'center' },
  h1: { ...fonts.display, fontSize: 28, color: colors.ink },
  hint: { ...fonts.body, fontSize: 14, color: colors.muted, lineHeight: 20 },
  kicker: { ...fonts.bodyBold, fontSize: 11.5, letterSpacing: 0.4, color: ORANGE, marginLeft: 2 },
  card: { ...lift(mode), flexDirection: 'row', alignItems: 'flex-start', gap: 14, padding: 14, borderRadius: 20, backgroundColor: colors.paper },
  title: { ...fonts.bodyBold, fontSize: 16, color: colors.ink },
  how: { ...fonts.body, fontSize: 14, lineHeight: 20, color: colors.muted },
  save: { ...fonts.bodyBold, fontSize: 13.5, color: ORANGE, marginTop: 4 },
  source: { ...fonts.body, fontSize: 12.5, color: colors.muted, textAlign: 'center' },
}));
