import { router } from 'expo-router';
import { Text, View } from 'react-native';
import { canEdit, splitInterests, type Child } from '../lib/data';
import { makeStyles, useTheme } from '../lib/ThemeContext';
import { fonts, lift, radius } from '../theme';
import { PressableScale } from './Motion';

/**
 * Sizes and interests, so family know what fits and what the child loves.
 * Tapping opens the About screen (parents edit there; family read it).
 * Hidden before the step 12 database update, and for family while nothing has been added.
 */
export function AboutCard({ child }: { child: Child }) {
  const s = useStyles();
  const { mode } = useTheme();
  const editor = canEdit(child.role);
  const filled = !!(child.clothing_size || child.shoe_size || child.interests);
  if (child.clothing_size === undefined || (!editor && !filled)) return null;
  return (
    <View style={{ gap: 8 }}>
      <Text accessibilityRole="header" style={s.heading}>About {child.name}</Text>
      <PressableScale
        accessibilityRole="button"
        accessibilityLabel={`About ${child.name}: sizes and interests`}
        onPress={() => router.push('/about')}
        style={[s.card, lift(mode)]}
      >
        {filled ? (
          <>
            <View style={{ flexDirection: 'row' }}>
              <View style={s.col}>
                <Text style={s.label}>Clothes</Text>
                <Text style={s.value} numberOfLines={1}>{child.clothing_size || '—'}</Text>
              </View>
              <View style={[s.col, s.divided]}>
                <Text style={s.label}>Shoes</Text>
                <Text style={s.value} numberOfLines={1}>{child.shoe_size || '—'}</Text>
              </View>
            </View>
            {child.interests ? (
              <Text style={s.loves} numberOfLines={3}>
                <Text style={s.lovesLabel}>Loves </Text>
                {splitInterests(child.interests).join(' · ')}
              </Text>
            ) : null}
            {editor ? <Text style={s.edit}>Edit</Text> : null}
          </>
        ) : (
          <Text style={s.empty}>Add {child.name}’s sizes and interests so family know what fits and what they love.</Text>
        )}
      </PressableScale>
    </View>
  );
}

const useStyles = makeStyles((colors) => ({
  heading: { ...fonts.display, fontSize: 20, letterSpacing: -0.3, color: colors.ink },
  card: { padding: 14, gap: 10, borderRadius: radius.md, backgroundColor: colors.paper },
  col: { flex: 1, gap: 2, paddingHorizontal: 10 },
  divided: { borderLeftWidth: 1, borderLeftColor: colors.line },
  label: { ...fonts.body, fontSize: 12, color: colors.muted },
  value: { ...fonts.display, fontSize: 18, color: colors.ink },
  loves: { ...fonts.body, fontSize: 14, lineHeight: 20, color: colors.ink, paddingHorizontal: 10 },
  lovesLabel: { ...fonts.bodyBold, color: colors.sageDark },
  edit: { ...fonts.bodyBold, fontSize: 13, color: colors.sageDark, paddingHorizontal: 10 },
  empty: { ...fonts.body, fontSize: 14, lineHeight: 20, color: colors.muted },
}));
