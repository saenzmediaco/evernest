import DateTimePicker from '@react-native-community/datetimepicker';
import { useState, type ReactNode } from 'react';
import { ActivityIndicator, Platform, Pressable, Text, TextInput, View, type StyleProp, type TextInputProps, type TextStyle, type ViewStyle } from 'react-native';
import { formatDate, fromISODate, toISODate } from '../lib/dates';
import { fonts, radius } from '../theme';
import { PressableScale } from './Motion';
import { tap, tick } from '../lib/haptics';
import { makeStyles, useTheme } from '../lib/ThemeContext';

export function Title({ children, style }: { children: ReactNode; style?: StyleProp<TextStyle> }) {
  const s = useStyles();
  return (
    <Text accessibilityRole="header" style={[s.title, style]}>
      {children}
    </Text>
  );
}

export function Label({ children, style }: { children: ReactNode; style?: StyleProp<TextStyle> }) {
  const s = useStyles();
  return <Text style={[s.label, style]}>{children}</Text>;
}

export function Body({ children, style, muted }: { children: ReactNode; style?: StyleProp<TextStyle>; muted?: boolean }) {
  const s = useStyles();
  const { colors } = useTheme();
  return <Text style={[s.body, muted && { color: colors.muted }, style]}>{children}</Text>;
}

export function PrimaryButton({
  label,
  onPress,
  disabled,
  busy,
  style,
}: {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  busy?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const s = useStyles();
  const { colors } = useTheme();
  const off = disabled || busy;
  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityState={{ disabled: off, busy }}
      onPress={
        off
          ? undefined
          : () => {
              tap();
              onPress();
            }
      }
      style={({ pressed }) => [s.primary, { backgroundColor: off ? colors.sageDisabled : pressed ? colors.sageDark : colors.sage }, style]}
    >
      {busy ? <ActivityIndicator color={colors.onSage} /> : <Text style={s.primaryText}>{label}</Text>}
    </PressableScale>
  );
}

export function SecondaryButton({ label, onPress, color: colorProp, style }: { label: string; onPress: () => void; color?: string; style?: StyleProp<ViewStyle> }) {
  const s = useStyles();
  const { colors } = useTheme();
  const color = colorProp ?? colors.sage;
  return (
    <PressableScale
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [s.secondary, { borderColor: color, opacity: pressed ? 0.75 : 1 }, style]}
    >
      <Text style={[s.secondaryText, { color }]}>{label}</Text>
    </PressableScale>
  );
}

export function Chip({ label, selected, onPress }: { label: string; selected: boolean; onPress: () => void }) {
  const s = useStyles();
  const { colors } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={() => {
        if (!selected) tick();
        onPress();
      }}
      style={[s.chip, selected ? { backgroundColor: colors.ink, borderColor: colors.ink } : null]}
    >
      <Text style={[s.chipText, selected ? { color: colors.cream } : null]}>{label}</Text>
    </Pressable>
  );
}

export function Field({ label, multiline, style, ...rest }: TextInputProps & { label: string }) {
  const s = useStyles();
  return (
    <View style={{ gap: 6 }}>
      <Label>{label}</Label>
      <TextInput
        accessibilityLabel={label}
        placeholderTextColor="#8A8FA3"
        multiline={multiline}
        style={[s.input, multiline && s.inputMulti, style]}
        {...rest}
      />
    </View>
  );
}

/** A date row: opens the phone's own date picker. Value is 'YYYY-MM-DD'. */
export function DateField({ label, value, onChange, maximumDate, minimumDate }: { label: string; value: string; onChange: (v: string) => void; maximumDate?: Date; minimumDate?: Date }) {
  const s = useStyles();
  const { colors } = useTheme();
  const [open, setOpen] = useState(false);
  return (
    <View style={{ gap: 6 }}>
      <Label>{label}</Label>
      {Platform.OS === 'ios' ? (
        <View style={[s.input, { justifyContent: 'center', alignItems: 'flex-start' }]}>
          <DateTimePicker
            value={fromISODate(value)}
            mode="date"
            display="compact"
            maximumDate={maximumDate}
            minimumDate={minimumDate}
            accentColor={colors.sage}
            onValueChange={(_e, d) => onChange(toISODate(d))}
          />
        </View>
      ) : (
        <>
          <Pressable accessibilityRole="button" accessibilityLabel={`${label}: ${formatDate(value)}. Change`} onPress={() => setOpen(true)} style={[s.input, { justifyContent: 'center' }]}>
            <Text style={s.body}>{formatDate(value)}</Text>
          </Pressable>
          {open && (
            <DateTimePicker
              value={fromISODate(value)}
              mode="date"
              maximumDate={maximumDate}
              minimumDate={minimumDate}
              onValueChange={(_e, d) => {
                setOpen(false);
                onChange(toISODate(d));
              }}
              onDismiss={() => setOpen(false)}
            />
          )}
        </>
      )}
    </View>
  );
}

export function ErrorText({ children }: { children: ReactNode }) {
  const s = useStyles();
  if (!children) return null;
  return (
    <Text accessibilityLiveRegion="polite" style={s.error}>
      {children}
    </Text>
  );
}

export function Centered({ children }: { children: ReactNode }) {
  const s = useStyles();
  return <View style={s.centered}>{children}</View>;
}

const useStyles = makeStyles((colors) => ({
  title: { ...fonts.display, fontSize: 30, color: colors.ink, lineHeight: 32, letterSpacing: -0.8 },
  label: { ...fonts.bodyBold, fontSize: 13, color: colors.muted },
  body: { ...fonts.body, fontSize: 15, color: colors.ink, lineHeight: 21 },
  primary: { height: 54, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 20 },
  primaryText: { ...fonts.bodyBold, fontSize: 16, color: colors.onSage },
  secondary: { height: 50, borderRadius: radius.pill, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 20 },
  secondaryText: { ...fonts.bodyBold, fontSize: 15 },
  chip: { minHeight: 36, paddingHorizontal: 14, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.paper, justifyContent: 'center' },
  chipText: { ...fonts.bodyBold, fontSize: 14, color: colors.ink },
  input: { minHeight: 48, paddingHorizontal: 14, borderRadius: radius.sm, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.paper, ...fonts.body, fontSize: 15, color: colors.ink },
  inputMulti: { minHeight: 110, paddingTop: 12, paddingBottom: 12, textAlignVertical: 'top', lineHeight: 21 },
  error: { ...fonts.bodySemi, fontSize: 14, color: colors.danger, lineHeight: 20 },
  centered: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, gap: 12, backgroundColor: colors.cream },
}));
