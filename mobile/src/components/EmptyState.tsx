import { Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { makeStyles, useTheme } from '../lib/ThemeContext';
import { fonts, lift, radius } from '../theme';
import { FadeIn } from './Motion';
import { Illustration, type ArtName } from './Illustration';
import { PrimaryButton } from './ui';

/**
 * The one look for every empty screen: a simple drawing in the brand colors, a short title,
 * one calm line, and at most one clear button.
 */
export function EmptyState({
  art,
  title,
  text,
  action,
  onAction,
  style,
}: {
  art: ArtName;
  title: string;
  text: string;
  action?: string;
  onAction?: () => void;
  style?: StyleProp<ViewStyle>;
}) {
  const s = useStyles();
  const { mode } = useTheme();
  return (
    <FadeIn style={[s.card, lift(mode), style]}>
      <View style={s.art}>
        <Illustration name={art} size={92} tinted={false} />
      </View>
      <Text accessibilityRole="header" style={s.title}>{title}</Text>
      <Text style={s.text}>{text}</Text>
      {action && onAction ? <PrimaryButton label={action} onPress={onAction} style={s.button} /> : null}
    </FadeIn>
  );
}

const useStyles = makeStyles((colors) => ({
  card: { alignItems: 'center', gap: 8, paddingVertical: 28, paddingHorizontal: 24, borderRadius: radius.lg, backgroundColor: colors.paper, marginTop: 8 },
  art: { width: 120, height: 120, borderRadius: 60, backgroundColor: colors.cream, alignItems: 'center', justifyContent: 'center', marginBottom: 6 },
  title: { ...fonts.display, fontSize: 21, letterSpacing: -0.3, color: colors.ink, textAlign: 'center' },
  text: { ...fonts.body, fontSize: 15, lineHeight: 21, color: colors.muted, textAlign: 'center', maxWidth: 300 },
  button: { alignSelf: 'stretch', marginTop: 10 },
}));
