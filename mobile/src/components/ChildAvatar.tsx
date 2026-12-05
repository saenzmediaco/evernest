import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { useState } from 'react';
import { ActivityIndicator, Alert, Linking, Pressable, Text, View } from 'react-native';
import { useApp } from '../lib/AppContext';
import { canEdit, setChildPhoto, type Child } from '../lib/data';
import { makeStyles } from '../lib/ThemeContext';
import { fonts } from '../theme';
import { CameraIcon } from './Icons';

const ORANGE = '#EE6A3C';

const PICK: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], allowsEditing: true, aspect: [1, 1], quality: 0.9 };

/** Round profile photo bubble for the child. Parents can tap it to add or change the photo. */
export function ChildAvatar({ child, size = 76 }: { child: Child; size?: number }) {
  const s = useStyles();
  const { reloadChildren } = useApp();
  const editor = canEdit(child.role);
  const [busy, setBusy] = useState(false);

  async function save(uri: string | null) {
    setBusy(true);
    try {
      await setChildPhoto(child, uri);
      await reloadChildren(child.id);
    } catch (e) {
      Alert.alert('Couldn’t save the photo', e instanceof Error ? e.message : 'Please try again.');
    } finally {
      setBusy(false);
    }
  }

  async function fromCamera() {
    const perm = await ImagePicker.requestCameraPermissionsAsync();
    if (!perm.granted) {
      Alert.alert('Camera is off', 'Allow camera access for EverNest in Settings.', [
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

  function open() {
    if (!editor || busy) return;
    Alert.alert(`${child.name}’s photo`, undefined, [
      { text: 'Take a photo', onPress: fromCamera },
      { text: 'Choose from my phone', onPress: fromLibrary },
      ...(child.avatar_path ? [{ text: 'Remove photo', style: 'destructive' as const, onPress: () => save(null) }] : []),
      { text: 'Cancel', style: 'cancel' as const },
    ]);
  }

  const round = { width: size, height: size, borderRadius: size / 2 };
  return (
    <Pressable
      onPress={open}
      disabled={!editor}
      accessibilityRole={editor ? 'button' : 'image'}
      accessibilityLabel={editor ? `${child.name}’s photo. Tap to ${child.avatar_url ? 'change' : 'add'} it.` : `${child.name}’s photo`}
    >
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
          <CameraIcon size={14} color="#FFFFFF" />
        </View>
      ) : null}
    </Pressable>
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
    backgroundColor: ORANGE,
    borderWidth: 2,
    borderColor: colors.paper,
    alignItems: 'center',
    justifyContent: 'center',
  },
}));
