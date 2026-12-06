import { useEffect, useRef, useState } from 'react';
import { Animated, Easing, KeyboardAvoidingView, Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { FullWindowOverlay } from 'react-native-screens';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { finishDialog, subscribeDialogs, type DialogButton, type DialogRequest } from '../lib/dialog';
import { makeStyles, useTheme } from '../lib/ThemeContext';
import { fonts } from '../theme';

/**
 * Shows EverNest pop-ups as a soft card that rises from the bottom, in the nest's colors.
 * On iPhone it sits in its own top window, so it also shows over modal screens and the photo viewer.
 */
export function DialogHost() {
  const [queue, setQueue] = useState<DialogRequest[]>([]);
  useEffect(() => subscribeDialogs(setQueue), []);
  const current = queue[0];
  if (!current) return null;
  const sheet = <Sheet key={current.id} d={current} />;
  return Platform.OS === 'ios' ? <FullWindowOverlay>{sheet}</FullWindowOverlay> : <View style={StyleSheet.absoluteFill}>{sheet}</View>;
}

function Sheet({ d }: { d: DialogRequest }) {
  const s = useStyles();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const [text, setText] = useState(d.input?.defaultValue ?? '');
  const [anim] = useState(() => new Animated.Value(0));
  const closing = useRef(false);

  useEffect(() => {
    Animated.timing(anim, { toValue: 1, duration: 200, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start();
  }, [anim]);

  const cancel = d.buttons.find((b) => b.style === 'cancel');
  const actions = d.buttons.filter((b) => b !== cancel);
  // One plain choice (like OK or Save) gets the filled accent button.
  const single = actions.length === 1 && actions[0].style !== 'destructive';

  function press(b: DialogButton | undefined) {
    if (closing.current) return;
    closing.current = true;
    Animated.timing(anim, { toValue: 0, duration: 150, easing: Easing.in(Easing.cubic), useNativeDriver: true }).start(() => {
      finishDialog(d.id);
      b?.onPress?.(d.input ? text.trim() : undefined);
    });
  }

  const translateY = anim.interpolate({ inputRange: [0, 1], outputRange: [40, 0] });
  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={s.fill}>
      <Animated.View style={[StyleSheet.absoluteFill, s.backdrop, { opacity: anim }]}>
        <Pressable accessibilityLabel="Close" style={StyleSheet.absoluteFill} onPress={() => press(cancel)} />
      </Animated.View>
      <Animated.View
        accessibilityViewIsModal
        style={[s.card, { marginBottom: Math.max(insets.bottom, 12), opacity: anim, transform: [{ translateY }] }]}
      >
        <View style={{ gap: 6, paddingHorizontal: 4 }}>
          <Text accessibilityRole="header" style={s.title}>{d.title}</Text>
          {d.message ? <Text style={s.message}>{d.message}</Text> : null}
        </View>
        {d.input ? (
          <TextInput
            value={text}
            onChangeText={setText}
            placeholder={d.input.placeholder}
            placeholderTextColor={colors.muted}
            autoFocus
            returnKeyType="done"
            onSubmitEditing={() => text.trim() && press(actions[actions.length - 1])}
            style={s.input}
          />
        ) : null}
        <View style={{ gap: 8, marginTop: 4 }}>
          {actions.map((b, i) => {
            const danger = b.style === 'destructive';
            const filled = single;
            const off = !!d.input && !text.trim();
            return (
              <Pressable
                key={`${b.text}-${i}`}
                accessibilityRole="button"
                accessibilityState={{ disabled: off }}
                disabled={off}
                onPress={() => press(b)}
                style={({ pressed }) => [
                  s.btn,
                  filled ? { backgroundColor: off ? colors.sageDisabled : colors.sage } : danger ? s.btnDanger : null,
                  pressed && { opacity: 0.8 },
                ]}
              >
                <Text style={[s.btnText, filled ? { color: colors.onSage } : danger ? { color: colors.danger } : null]}>{b.text ?? 'OK'}</Text>
              </Pressable>
            );
          })}
          {cancel ? (
            <Pressable accessibilityRole="button" onPress={() => press(cancel)} style={({ pressed }) => [s.btn, s.btnCancel, pressed && { opacity: 0.7 }]}>
              <Text style={[s.btnText, { color: colors.muted }]}>{cancel.text ?? 'Cancel'}</Text>
            </Pressable>
          ) : null}
        </View>
      </Animated.View>
    </KeyboardAvoidingView>
  );
}

const useStyles = makeStyles((colors) => ({
  fill: { flex: 1, justifyContent: 'flex-end' },
  backdrop: { backgroundColor: 'rgba(20,20,24,0.38)' },
  card: { marginHorizontal: 10, padding: 18, paddingTop: 22, borderRadius: 30, backgroundColor: colors.paper, gap: 12, shadowColor: '#000', shadowOpacity: 0.15, shadowRadius: 20, shadowOffset: { width: 0, height: 6 } },
  title: { ...fonts.display, fontSize: 20, color: colors.ink, lineHeight: 25 },
  message: { ...fonts.body, fontSize: 15, color: colors.muted, lineHeight: 21 },
  input: { minHeight: 50, paddingHorizontal: 14, borderRadius: 16, borderWidth: 1.5, borderColor: colors.line, backgroundColor: colors.cream, ...fonts.body, fontSize: 16, color: colors.ink },
  btn: { minHeight: 52, borderRadius: 26, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 18, backgroundColor: colors.paperWarm },
  btnDanger: { backgroundColor: colors.peach },
  btnCancel: { backgroundColor: 'transparent', minHeight: 46 },
  btnText: { ...fonts.bodyBold, fontSize: 16, color: colors.ink },
}));
