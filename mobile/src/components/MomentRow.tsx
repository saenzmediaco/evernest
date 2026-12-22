import { router } from 'expo-router';
import { Pressable, Text, View } from 'react-native';
import type { Milestone } from '../lib/data';
import { ageLabel, formatDate } from '../lib/dates';
import { fonts, lift } from '../theme';
import { makeStyles, useTheme } from '../lib/ThemeContext';
import { MediaThumb } from './MediaThumb';

/** One moment as a row: photo, title, kind and date. Opens the moment. */
export function MomentRow({ m, birth, right }: { m: Milestone; birth?: string | null; right?: React.ReactNode }) {
  const s = useStyles();
  const { categoryColor } = useTheme();
  const cc = categoryColor(m.category);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${m.title}, ${formatDate(m.happened_on)}${m.media_type === 'video' ? ', video' : ''}`}
      onPress={() => router.push({ pathname: '/milestone/[id]', params: { id: m.id } })}
      style={({ pressed }) => [s.row, pressed && { opacity: 0.85 }]}
    >
      <MediaThumb m={m} toneOverride={cc.soft} style={s.thumb} iconSize={22} />
      <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
        <Text style={[s.kicker, { color: cc.text }]}>
          {m.category}
          {birth ? ` · ${ageLabel(birth, m.happened_on)}` : ''}
        </Text>
        <Text style={s.title} numberOfLines={2}>{m.title}</Text>
        <Text style={s.meta} numberOfLines={1}>
          {formatDate(m.happened_on)}
          {m.place ? ` · ${m.place}` : ''}
          {m.audience === 'parents' ? ' · just parents' : m.audience === 'some' ? ' · chosen people' : ''}
        </Text>
      </View>
      {right}
    </Pressable>
  );
}

const useStyles = makeStyles((colors, mode) => ({
  row: { ...lift(mode), flexDirection: 'row', alignItems: 'center', gap: 12, padding: 10, borderRadius: 22, backgroundColor: colors.paper },
  thumb: { width: 68, height: 68, borderRadius: 16 },
  kicker: { ...fonts.bodyBold, fontSize: 11, textTransform: 'uppercase', letterSpacing: 0.5 },
  title: { ...fonts.heading, fontSize: 17, color: colors.ink },
  meta: { ...fonts.body, fontSize: 12, color: colors.muted },
}));
