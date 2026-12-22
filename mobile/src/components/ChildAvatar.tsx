import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { useRef, useState } from 'react';
import { ActivityIndicator, Animated, Linking, Modal, Pressable, ScrollView, Text, useWindowDimensions, View, type AccessibilityActionEvent } from 'react-native';
import { Dialog } from '../lib/dialog';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useApp } from '../lib/AppContext';
import { canEdit, setChildPhoto, type Child } from '../lib/data';
import { makeStyles, useTheme } from '../lib/ThemeContext';
import { fonts } from '../theme';
import { CameraIcon } from './Icons';
import { useSwipeDown } from '../lib/useSwipeDown';


const PICK: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], allowsEditing: true, aspect: [1, 1], quality: 0.9 };

/** Viewing, changing and removing the child's profile photo, shared by the round bubble and the Home cover. */
export function useChildPhoto(child: Child) {
  const { reloadChildren } = useApp();
  const editor = canEdit(child.role);
  const [busy, setBusy] = useState(false);
  const [viewing, setViewing] = useState(false);

  async function save(uri: string | null) {
    setBusy(true);
    try {
      await setChildPhoto(child, uri);
      await reloadChildren(child.id);
    } catch (e) {
      Dialog.alert('Couldn’t save the photo', e instanceof Error ? e.message : 'Please try again.');
    } finally {
      setBusy(false);
    }
  }

  async function fromCamera() {
    const perm = await ImagePicker.requestCameraPermissionsAsync();
    if (!perm.granted) {
      Dialog.alert('Camera is off', 'Allow camera access for EverNest in Settings.', [
        { text: 'Not now', style: 'cancel' },
        { text: 'Open Settings', onPress: () => Linking.openSettings() },
      ]);
      return;
    }
    const r = await ImagePicker.launchCameraAsync(PICK);
    if (!r.canceled && r.assets[0]) await save(r.assets[0].uri);
  }

  async function fromLibrary() {
    const r = await ImagePicker.launchImageLibraryAsync(PICK);
    if (!r.canceled && r.assets[0]) await save(r.assets[0].uri);
  }

  function edit() {
    if (!editor || busy) return;
    Dialog.alert(`${child.name}’s photo`, undefined, [
      { text: 'Take a photo', onPress: fromCamera },
      { text: 'Choose from my phone', onPress: fromLibrary },
      ...(child.avatar_path ? [{ text: 'Remove photo', style: 'destructive' as const, onPress: () => save(null) }] : []),
      { text: 'Cancel', style: 'cancel' as const },
    ]);
  }

  function tap() {
    if (busy) return;
    if (child.avatar_url) setViewing(true);
    else edit();
  }

  const hasPhoto = !!child.avatar_url;
  /** Spread into the Pressable that shows the photo. */
  const press = {
    onPress: tap,
    onLongPress: editor ? edit : undefined,
    delayLongPress: 350,
    disabled: !hasPhoto && !editor,
    accessibilityRole: hasPhoto || editor ? ('button' as const) : ('image' as const),
    accessibilityLabel: `${child.name}’s photo`,
    accessibilityHint: hasPhoto ? (editor ? 'Tap to view. Press and hold to change it.' : 'Tap to view') : editor ? 'Tap to add a photo' : undefined,
    accessibilityActions: editor && hasPhoto ? [{ name: 'longpress', label: 'Change photo' }] : undefined,
    onAccessibilityAction: (e: AccessibilityActionEvent) => {
      if (e.nativeEvent.actionName === 'longpress') edit();
    },
  };
  /** The full screen photo; render it next to the Pressable. */
  const viewer = hasPhoto ? (
    <PhotoView
      url={child.avatar_url!}
      cacheKey={child.avatar_path ?? undefined}
      visible={viewing}
      onClose={() => setViewing(false)}
      onChange={
        editor
          ? () => {
              setViewing(false);
              // Let the viewer close before the menu opens.
              setTimeout(edit, 350);
            }
          : undefined
      }
    />
  ) : null;
  return { press, busy, viewer };
}

/**
 * Round profile photo bubble for the child. Tap to see the photo full screen (pinch to zoom).
 * Parents press and hold to change or remove it (or tap, when there is no photo yet).
 */
export function ChildAvatar({ child, size = 76 }: { child: Child; size?: number }) {
  const s = useStyles();
  const { colors } = useTheme();
  const editor = canEdit(child.role);
  const { press, busy, viewer } = useChildPhoto(child);
  const round = { width: size, height: size, borderRadius: size / 2 };
  return (
    <>
    <Pressable {...press}>
      <View style={[s.bubble, round]}>
        {child.avatar_url ? (
          <Image source={{ uri: child.avatar_url, cacheKey: child.avatar_path ?? undefined }} style={round} contentFit="cover" />
        ) : (
          <Text style={[s.initial, { fontSize: Math.round(size * 0.42) }]}>{child.name.trim().charAt(0).toUpperCase()}</Text>
        )}
        {busy ? (
          <View style={[s.busy, round]}>
            <ActivityIndicator color="#FFFFFF" />
          </View>
        ) : null}
      </View>
      {editor && !child.avatar_url ? (
        <View style={s.badge}>
          <CameraIcon size={14} color={colors.onSage} />
        </View>
      ) : null}
    </Pressable>
    {viewer}
    </>
  );
}

/** The profile photo full screen on black, pinch to zoom. */
function PhotoView({ url, cacheKey, visible, onClose, onChange }: { url: string; cacheKey?: string; visible: boolean; onClose: () => void; onChange?: () => void }) {
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const pill = { paddingHorizontal: 16, height: 36, borderRadius: 18, backgroundColor: 'rgba(255,255,255,0.2)', alignItems: 'center' as const, justifyContent: 'center' as const };
  const label = { color: '#FFFFFF', ...fonts.bodyBold, fontSize: 15 };
  // Pull down to close; while zoomed in, the photo pans instead.
  const zoomed = useRef(false);
  const swipe = useSwipeDown(onClose, () => !zoomed.current);
  return (
    <Modal visible={visible} animationType="fade" transparent onRequestClose={onClose} supportedOrientations={['portrait', 'landscape']}>
      <Animated.View {...swipe.panHandlers} style={[{ flex: 1, backgroundColor: '#000' }, swipe.style]}>
        <ScrollView
          style={{ width, height }}
          maximumZoomScale={4}
          minimumZoomScale={1}
          centerContent
          showsVerticalScrollIndicator={false}
          showsHorizontalScrollIndicator={false}
          scrollEventThrottle={32}
          onScroll={(e) => {
            zoomed.current = (e.nativeEvent.zoomScale ?? 1) > 1.01;
          }}
        >
          <Image source={{ uri: url, cacheKey }} style={{ width, height }} contentFit="contain" accessibilityIgnoresInvertColors />
        </ScrollView>
        <View style={{ position: 'absolute', top: insets.top + 8, left: 16, right: 16, flexDirection: 'row', justifyContent: 'space-between' }}>
          {onChange ? (
            <Pressable accessibilityRole="button" onPress={onChange} hitSlop={10} style={pill}>
              <Text style={label}>Change</Text>
            </Pressable>
          ) : <View />}
          <Pressable accessibilityRole="button" onPress={onClose} hitSlop={10} style={pill}>
            <Text style={label}>Done</Text>
          </Pressable>
        </View>
      </Animated.View>
    </Modal>
  );
}

const useStyles = makeStyles((colors) => ({
  bubble: {
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    backgroundColor: colors.sageSoft,
    borderWidth: 3,
    borderColor: colors.paper,
    shadowColor: '#000',
    shadowOpacity: 0.12,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
  },
  initial: { ...fonts.display, color: colors.sageDark },
  busy: { position: 'absolute', alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(0,0,0,0.35)' },
  badge: {
    position: 'absolute',
    right: -2,
    bottom: -2,
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: colors.sage,
    borderWidth: 2,
    borderColor: colors.paper,
    alignItems: 'center',
    justifyContent: 'center',
  },
}));
