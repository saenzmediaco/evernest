import { router } from 'expo-router';
import { Pressable, Text, View } from 'react-native';
import type { Milestone } from '../lib/data';
import { formatDate } from '../lib/dates';
import { makeStyles } from '../lib/ThemeContext';
import { fonts, radius } from '../theme';
import { BOLD } from '../themes';
import { CameraIcon } from './Icons';
import { PhotoCard } from './PhotoCard';
import { Skeleton } from './Skeleton';

const SHOWN = 3;
/** Fewer moments get taller cards, so one or two still fill the space. */
const HEIGHTS = [138, 210, 168, 138];
const CAPTIONS = [BOLD.coral, BOLD.yellow, BOLD.teal];

/** The newest moments side by side near the top of Home. `items` is newest first, or null while loading. */
export function RecentMoments({ name, items, editor }: { name: string; items: Milestone[] | null; editor: boolean }) {
  const s = useStyles();
  const recent = items?.slice(0, SHOWN) ?? [];
  // Family members can't add moments, so an empty nest has nothing to offer them here.
  if (items && !items.length && !editor) return null;
  const height = HEIGHTS[recent.length];
  return (
    <View>
      <View style={s.head}>
        <Text accessibilityRole="header" style={s.title} numberOfLines={1}>{name}’s moments</Text>
        {items && items.length > SHOWN ? (
          <Pressable accessibilityRole="button" accessibilityLabel={`See all of ${name}’s moments`} hitSlop={10} onPress={() => router.replace('/scrapbook')}>
            <Text style={s.seeAll}>See all ›</Text>
          </Pressable>
        ) : null}
      </View>
      {items === null ? (
        <View style={s.row} accessibilityLabel="Loading moments">
          {[0, 1, 2].map((i) => <Skeleton key={i} height={height} r={radius.md} style={{ flex: 1 }} />)}
        </View>
      ) : recent.length ? (
        <View style={s.row}>
          {recent.map((m, i) => (
            <PhotoCard
              key={m.id}
              m={m}
              caption={CAPTIONS[i]}
              titleSize={recent.length === 1 ? 19 : recent.length === 2 ? 15 : 13}
              style={{ flex: 1, height, borderRadius: radius.md }}
              accessibilityLabel={`${m.title}, ${formatDate(m.happened_on)}`}
              href={{ pathname: '/milestone/[id]', params: { id: m.id } }}
            />
          ))}
        </View>
      ) : (
        <Pressable accessibilityRole="button" onPress={() => router.push('/add')} style={({ pressed }) => [s.prompt, pressed && { opacity: 0.85 }]}>
          <View style={s.promptIcon}><CameraIcon size={22} color="#FFFFFF" /></View>
          <View style={{ flex: 1 }}>
            <Text style={s.promptTitle}>Save {name}’s first moment</Text>
            <Text style={s.promptText}>A photo or video, and the story behind it.</Text>
          </View>
        </Pressable>
      )}
    </View>
  );
}

const useStyles = makeStyles((colors) => ({
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10, minHeight: 28, marginBottom: 12 },
  title: { ...fonts.display, fontSize: 22, letterSpacing: -0.4, color: colors.ink, flexShrink: 1 },
  seeAll: { ...fonts.bodyBold, fontSize: 13, color: colors.sageDark },
  row: { flexDirection: 'row', gap: 8 },
  prompt: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderRadius: 22, backgroundColor: BOLD.coral.fill },
  promptIcon: { width: 44, height: 44, borderRadius: 22, backgroundColor: BOLD.coral.on, alignItems: 'center', justifyContent: 'center' },
  promptTitle: { ...fonts.bodyBold, fontSize: 15, color: BOLD.coral.on },
  promptText: { ...fonts.body, fontSize: 12.5, lineHeight: 17, color: BOLD.coral.on },
}));
